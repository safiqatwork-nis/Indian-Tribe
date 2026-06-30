/**
 * Product Module Add Functions
 */

// Initialize event listeners after DOM is ready
function initializeProductFormListeners() {
    // Product form submit listener
    const productForm = document.getElementById('addProductForm');
    if (productForm) {
        productForm.removeEventListener('submit', handleProductSubmit);
        productForm.addEventListener('submit', handleProductSubmit);
        console.log('✅ Product form submit listener attached to addProductForm');
    } else {
        console.error('❌ addProductForm not found');
    }
}

/**
 * Collect Taste Segments from the form
 */
function collectTasteSegments() {
    const segments = [];
    document.querySelectorAll(".htu-segment").forEach((seg) => {
        const title = seg.querySelector(".htu-title").value.trim();
        const desc = seg.querySelector(".htu-description").value.trim();
        const imageInput = seg.querySelector(".htu-image");

        // Only add if at least title or description is present
        if (title || desc) {
            const segment = { title, description: desc };
            if (imageInput && imageInput.files && imageInput.files[0]) {
                segment.image = imageInput.files[0];
            }
            segments.push(segment);
        }
    });
    return segments;
}

/**
 * Handle product form submission
 */
async function handleProductSubmit(e) {
    e.preventDefault();
    e.stopPropagation();

    // 1. Collect and Validate Basics
    const name = document.getElementById("prodName").value.trim();
    const price = document.getElementById("prodPrice").value;
    const categoryId = document.getElementById("prodCategory").value;
    const variations = collectPriceVariations();

    if (!name) { showToast("❌ Product name is required", "error"); return false; }
    if (!price || price <= 0) { showToast("❌ Valid base price is required", "error"); return false; }
    if (!categoryId) { showToast("❌ Please select a category", "error"); return false; }
    if (!variations || variations.length === 0) {
        showToast("❌ Please add at least one price variation", "error");
        return false;
    }

    try {
        const formData = new FormData();

        // Identification
        const shopId = localStorage.getItem("shop_id") || "";
        const userId = localStorage.getItem("user_id") || "";
        formData.append("shop_id", shopId);
        formData.append("user_id", userId);

        // Basic Fields
        formData.append("name", name);
        formData.append("slug", document.getElementById("prodSlug").value.trim());
        formData.append("description", document.getElementById("prodDesc").value.trim());
        formData.append("product_description", document.getElementById("prodProductDesc").value.trim());
        formData.append("benefits", document.getElementById("prodBenefits").value.trim());
        formData.append("how_to_use", document.getElementById("prodHowToUse").value.trim());
        formData.append("kids_age", document.getElementById("prodKids").value);

        // Numeric/Enum Fields
        formData.append("price", price);
        formData.append("stock", document.getElementById("prodStock").value || "0");
        formData.append("category_id", categoryId);

        formData.append("status", document.getElementById("prodStatus").value || "active");

        // Flags (Sending both naming variants for is_fourth_section)
        const isNew = document.getElementById("prodNew")?.checked ? "1" : "0";
        const isBest = document.getElementById("prodBestSeller")?.checked ? "1" : "0";
        const isSale = document.getElementById("prodFourthSection")?.checked ? "1" : "0";

        formData.append("is_new_arrival", isNew);
        formData.append("is_best_seller", isBest);
        formData.append("is_fourth_section", isSale); // Added for consistency with list.js
        formData.append("on_sale", isSale);           // Matching edit.js and HTML name attribute

        // Price Variations
        formData.append("variations", JSON.stringify(variations));

        // Images
        const imageFiles = getImageFiles();
        imageFiles.forEach((file, index) => {
            if (file) {
                formData.append(`image_${index}`, file);
            }
        });

        // Taste Segments
        const segments = collectTasteSegments();
        segments.forEach((seg, index) => {
            formData.append(`taste_segments[${index}][title]`, seg.title);
            formData.append(`taste_segments[${index}][description]`, seg.description);
            if (seg.image) {
                formData.append(`taste_icon_${index}`, seg.image);
            }
        });

        showLoading("products");
        if (typeof setButtonLoading === 'function') {
            setButtonLoading("productSubmitBtn", true, "Adding...");
        }

        console.log("🚀 Pre-flight check (Add Product):");
        const debugEntries = {};
        for (let [key, val] of formData.entries()) {
            debugEntries[key] = val instanceof File ? `[File: ${val.name}]` : val;
        }
        console.table(debugEntries);

        // Using apiFetch wrapper for better CORS/preflight handling
        const response = await apiFetch(`${API_BASE}/add_product.php`, {
            method: "POST",
            body: formData,
        });

        const rawText = await response.text();
        console.log("📥 Raw Server Response:", rawText);

        let data;
        try {
            data = JSON.parse(rawText);
        } catch (e) {
            console.error("❌ JSON Parse Error. Raw response:", rawText);
            throw new Error("Server returned invalid format. Check console.");
        }

        hideLoading("products");
        if (typeof setButtonLoading === 'function') setButtonLoading("productSubmitBtn", false);

        if (data.success) {
            showToast("✅ Product added successfully!", "success");
            e.target.reset();
            resetPriceVariations();
            if (typeof resetImageUploadSlots === 'function') resetImageUploadSlots();
            // initializeImageUploadSlots(); -> No longer needed if we reset logic is correct, but let's keep it safe or remove it. Better to use resetImageUploadSlots.
            if (typeof initializeImageUploadSlots === 'function') initializeImageUploadSlots();
            loadProducts();
        } else {
            showToast("❌ " + (data.message || "Failed to add product"), "error");
        }
    } catch (error) {
        console.error("❌ Add Product Failed:", error);
        hideLoading("products");
        if (typeof setButtonLoading === 'function') setButtonLoading("productSubmitBtn", false);
        showToast("❌ " + error.message, "error");
    }

    return false;
}


// Export functions to global scope
window.handleProductSubmit = handleProductSubmit;
window.initializeProductFormListeners = initializeProductFormListeners;
