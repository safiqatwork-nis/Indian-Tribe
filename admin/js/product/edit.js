/**
 * Product Module Edit Functions
 */

/**
 * Edit product
 */
async function editProduct(productId) {
    // Scroll first for immediate feedback
    document.getElementById("productFormCard").scrollIntoView({ behavior: "smooth" });

    const product = products.find((p) => p.id == productId);
    if (!product) {
        showToast("❌ Product not found", "error");
        return;
    }

    console.log("🔍 Editing product:", product);

    // STEP 1: Load categories (async)
    const categoriesLoaded = await loadCategoriesForDropdown();
    if (!categoriesLoaded) {
        showToast("❌ Failed to load categories", "error");
        return;
    }

    // STEP 2: Fill basic fields
    document.getElementById("prodId").value = product.id;
    document.getElementById("prodName").value = product.name;
    document.getElementById("prodSlug").value = product.slug;
    document.getElementById("prodProductDesc").value = product.product_description || "";
    document.getElementById("prodBenefits").value = product.benefits || "";
    document.getElementById("prodHowToUse").value = product.how_to_use || "";
    document.getElementById("prodKids").value = product.kids_age || "";
    document.getElementById("prodPrice").value = product.price;
    document.getElementById("prodStock").value = product.stock;

    // Detect correct category ID
    let categoryId =
        product.category_id ||
        product.categoryId ||
        product.cat_id ||
        product.catId ||
        null;

    console.log("📦 Product category ID:", categoryId);

    // STEP 3: Set CATEGORY DROPDOWN correctly
    if (categoryId) {
        const categorySelect = document.getElementById("prodCategory");
        const targetValue = String(categoryId);

        console.log("🔍 Waiting for category option:", targetValue);
        await waitForOption(categorySelect, targetValue);

        categorySelect.value = targetValue;
        console.log("✅ Category selected:", targetValue);


    } else {
        console.warn("⚠️ No category ID in product");
    }

    // STEP 6: Status, New Arrival, Best Seller & 4th Section
    document.getElementById("prodStatus").value = product.status || "active";

    // Handle new arrival (check multiple field names)
    document.getElementById("prodNew").checked =
        product.is_new_arrival == 1 || product.is_new_arrival == "1" || product.isNewArrival == 1;

    // Handle best seller (check multiple field names)
    document.getElementById("prodBestSeller").checked =
        product.is_best_seller == 1 || product.is_best_seller == "1" || product.isBestSeller == 1;

    // STEP 9: Price variations
    loadPriceVariations(product.variations || []);

    // STEP 10: Load images into upload slots
    if (product.images && product.images.length > 0) {
        if (typeof loadImagesForEdit === 'function') {
            loadImagesForEdit(product.images);
        }
    } else {
        if (typeof initializeImageUploadSlots === 'function') {
            initializeImageUploadSlots();
        }
    }

    // STEP 11: Load Taste Segments
    // Reset deleted segments set
    window.deletedTasteSegments = new Set();

    if (typeof loadTasteSegments === 'function') {
        // Assuming product.taste_segments exists from backend
        loadTasteSegments(product.taste_segments || []);
    }

    // STEP 12: Clear file inputs (new upload prepared)
    document.querySelectorAll(".image-upload-slot").forEach((slot) => {
        const input = slot.querySelector(".image-input");
        if (input) input.value = "";
    });

    // STEP 13: Switch UI to Edit Mode
    if (typeof switchToEditMode === 'function') {
        switchToEditMode("product");
    }

    // Scroll smoothly to form
    document.getElementById("products").scrollIntoView({ behavior: "smooth" });

    showToast("📝 Product data loaded for editing", "info");
}

/**
 * Handle product save (edit mode)
 */
/**
 * Handle product save (edit mode)
 */
/* ============================================================
   ROBUST PRODUCT EDIT HANDLER
   ============================================================ */
async function handleProductSave() {
    console.log('💾 handleProductSave initiated');

    // 1. COLLECT BASIC IDS
    const productId = document.getElementById('prodId')?.value || "";
    const shopId = localStorage.getItem("shop_id") || "";
    const userId = localStorage.getItem("user_id") || "";

    if (!productId) {
        showToast('❌ Critical Error: Product ID missing', 'error');
        return;
    }

    // 2. COLLECT AND VALIDATE CORE FIELDS
    const name = document.getElementById('prodName')?.value.trim();
    const price = document.getElementById('prodPrice')?.value;
    const categoryId = document.getElementById('prodCategory')?.value;

    if (!name) { showToast('❌ Product name is required', 'error'); return; }
    if (!price || price <= 0) { showToast('❌ Valid price is required', 'error'); return; }
    if (!categoryId) { showToast('❌ Category is required', 'error'); return; }

    // 3. COLLECT VARIATIONS
    const variations = typeof collectPriceVariations === 'function' ? collectPriceVariations() : [];
    if (!variations || variations.length === 0) {
        showToast("❌ Please add at least one price variation", "error");
        return;
    }

    try {
        const formData = new FormData();

        // IDENTIFICATION (Send both variations of ID to be safe)
        formData.append('id', productId);
        formData.append('product_id', productId);
        formData.append('shop_id', shopId);
        formData.append('user_id', userId);

        // TEXT FIELDS
        formData.append('name', name);
        formData.append('slug', document.getElementById('prodSlug')?.value.trim() || "");
        formData.append('product_description', document.getElementById('prodProductDesc')?.value.trim() || "");
        formData.append('benefits', document.getElementById('prodBenefits')?.value.trim() || "");
        formData.append('how_to_use', document.getElementById('prodHowToUse')?.value.trim() || "");
        formData.append('kids_age', document.getElementById('prodKids')?.value || "");

        // REDUNDANT FIELDS (In case backend still validates them)
        formData.append('description', document.getElementById('prodDesc')?.value.trim() || "");

        // NUMERIC/ENUM FIELDS
        formData.append('price', price);
        formData.append('stock', document.getElementById('prodStock')?.value || "0");
        formData.append('category_id', categoryId);



        formData.append('status', document.getElementById('prodStatus')?.value || "active");

        // BOOLEAN FLAGS
        formData.append(
            'is_new_arrival',
            document.getElementById('prodNew')?.checked ? '1' : '0'
        );

        formData.append(
            'is_best_seller',
            document.getElementById('prodBestSeller')?.checked ? '1' : '0'
        );

        formData.append(
            'on_sale',
            document.getElementById('prodFourthSection')?.checked ? '1' : '0'
        );

        // Added for consistency with list.js and add.js
        formData.append('is_fourth_section', document.getElementById('prodFourthSection')?.checked ? '1' : '0');


        // COMPLEX DATA
        formData.append('variations', JSON.stringify(variations));

        // IMAGES
        if (typeof getImageFiles === 'function') {
            const imageFiles = getImageFiles();
            imageFiles.forEach((file, index) => {
                if (file) formData.append(`image_${index}`, file);
            });
        }

        if (typeof getDeleteFlags === 'function') {
            const deleteFlags = getDeleteFlags();
            deleteFlags.forEach((flag, index) => {
                formData.append(`delete_image_${index}`, flag);
            });
        }

        // TASTE SEGMENTS
        document.querySelectorAll(".htu-segment").forEach((seg, index) => {
            const t = seg.querySelector(".htu-title")?.value.trim() || "";
            const d = seg.querySelector(".htu-description")?.value.trim() || "";
            const sid = seg.dataset.id || "";
            if (t || d) {
                formData.append(`taste_segments[${index}][id]`, sid);
                formData.append(`taste_segments[${index}][title]`, t);
                formData.append(`taste_segments[${index}][description]`, d);
                const file = seg.querySelector(".htu-image")?.files?.[0];
                if (file) formData.append(`taste_icon_${index}`, file);
            }
        });

        if (window.deletedTasteSegments instanceof Set) {
            window.deletedTasteSegments.forEach(delId => formData.append("delete_taste_segments[]", delId));
        }

        // LOGGING
        console.log('🚀 PRE-FLIGHT CHECK (Save Product):');
        const entries = {};
        for (let [key, val] of formData.entries()) {
            entries[key] = val instanceof File ? `[File: ${val.name}]` : val;
        }
        console.table(entries);

        showLoading('products');
        if (typeof setButtonLoading === 'function') setButtonLoading("productSaveBtn", true, "Saving...");

        // Using apiFetch wrapper for better CORS/preflight handling
        const response = await apiFetch(`${API_BASE}/edit_product.php`, {
            method: 'POST',
            body: formData,
        });

        const rawText = await response.text();
        console.log('📥 Raw Server Response:', rawText);

        let data;
        try {
            data = JSON.parse(rawText);
        } catch (e) {
            console.error('❌ Failed to parse response as JSON:', rawText);
            showToast('❌ Server returned an invalid format', 'error');
            hideLoading('products');
            return;
        }

        hideLoading('products');
        if (typeof setButtonLoading === 'function') setButtonLoading("productSaveBtn", false);

        if (data.success) {
            showToast('✅ Product updated successfully!', 'success');
            if (typeof switchToAddMode === 'function') switchToAddMode('product');
            if (typeof resetPriceVariations === 'function') resetPriceVariations();
            if (typeof resetImageUploadSlots === 'function') resetImageUploadSlots();
            window.deletedTasteSegments = new Set();
            loadProducts();
        } else {
            console.error('❌ Server Error:', data.message);
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        console.error('❌ Request Failed:', error);
        hideLoading('products');
        if (typeof setButtonLoading === 'function') setButtonLoading("productSaveBtn", false);
        showToast('❌ Connection error: ' + error.message, 'error');
    }
}

/**
 * Handle product cancel (edit mode)
 */
function handleProductCancel() {
    if (typeof switchToAddMode === 'function') {
        switchToAddMode('product');
    }
    resetPriceVariations();
    if (typeof resetImageUploadSlots === 'function') resetImageUploadSlots();
    showToast('📝 Edit cancelled', 'info');
}

// Export functions to global scope
// Export functions to global scope
window.editProduct = editProduct;
window.handleProductSave = handleProductSave;
window.handleProductCancel = handleProductCancel;

// Initialize listeners
function initializeEditListeners() {
    const saveBtn = document.getElementById('productSaveBtn');
    if (saveBtn) {
        // Remove existing to prevent duplicates
        saveBtn.removeEventListener('click', handleProductSave);
        saveBtn.addEventListener('click', handleProductSave);
        console.log('✅ Product save button listener attached from edit.js');
    } else {
        console.error('❌ productSaveBtn not found in edit.js');
    }

    const cancelBtn = document.getElementById('productCancelBtn');
    if (cancelBtn) {
        cancelBtn.removeEventListener('click', handleProductCancel);
        cancelBtn.addEventListener('click', handleProductCancel);
        console.log('✅ Product cancel button listener attached from edit.js');
    }
}

// Run initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeEditListeners);
} else {
    initializeEditListeners();
}
