/**
 * Quick View Shared Logic
 * Centralizes modal population and display for all product sections.
 */

window.dynamicProductCache = window.dynamicProductCache || {};

document.addEventListener("DOMContentLoaded", () => {
    setupGlobalQuickViewHandlers();
});

/**
 * Global event delegation for Quick View buttons
 */
function setupGlobalQuickViewHandlers() {
    document.body.addEventListener("click", async (e) => {
        const btn = e.target.closest(".quick-view-btn");
        if (!btn) return;

        // If the button has an onclick attribute (old style), let it handle itself 
        // OR better yet, let's transition to data-attributes.
        // If it's a dynamic button, it should have data-product-id.
        const productId = btn.dataset.productId || btn.dataset.item;
        if (!productId) {
            // Check if it's within a card that has the ID
            const card = btn.closest("[data-product-id], [data-item]");
            if (card) {
                const id = card.dataset.productId || card.dataset.item;
                if (id) {
                    e.preventDefault();
                    e.stopPropagation();
                    openQuickView(id);
                }
            }
            return;
        }

        e.preventDefault();
        e.stopPropagation();
        openQuickView(productId);
    });
}



/**
 * Opens and populates the Quick View modal.
 * Can be called with just productId (checks cache) or productId + data.
 */
async function openQuickView(productId, image, name, price, oldPrice, description) {
    const modal = document.querySelector(".modal-quickview-block");
    const modalMain = document.querySelector(".modal-quickview-main");

    if (!modal || !modalMain) {
        console.warn("Quick View Modal elements not found in DOM");
        return;
    }

    // 1. Determine Product Data
    let product = null;

    // If more than 2 arguments passed, it's the old style call
    if (arguments.length > 1) {
        product = {
            id: productId,
            name: name,
            image: image,
            price: price,
            origin_price: oldPrice,
            description: description
        };
    } else {
        // New style: Try cache first
        product = window.dynamicProductCache[String(productId)];
    }

    // 2. Fetch if not available (and only productID was provided)
    if (!product && productId) {
        try {
            const apiBase = "https://indiantribe.brandmindz.com/routes/auth/shop";
            const res = await fetch(`${apiBase}/get_product.php?id=${productId}`);
            const data = await res.json();
            if (data.success) {
                product = data.product || data.data || data;
                window.dynamicProductCache[String(productId)] = product;
            }
        } catch (err) {
            console.error("Quick View Fetch Error:", err);
        }
    }

    if (!product) {
        console.warn("Could not find product data for Quick View:", productId);
        return;
    }

    // 3. Populate Modal
    populateQuickViewModal(modalMain, product);

    // 4. Show Modal
    modal.classList.add("open");
    modalMain.classList.add("open");
    document.body.style.overflow = "hidden";
}

/**
 * Fills the modal elements with product data.
 */
function populateQuickViewModal(modalMain, product) {
    // Current Product ID for other handlers (Wishlist/Cart)
    modalMain.dataset.currentProductId = String(product.id || product.product_id || "");

    // Images
    const listImg = modalMain.querySelector(".list-img");
    let images = [];
    if (Array.isArray(product.images)) {
        images = product.images.filter(img => img && img !== "__EMPTY__");
    } else if (product.image) {
        images = [product.image];
    }

    // Standardize Image URLs
    const fullImages = images.map(img => {
        if (!img) return "assets/images/no-image.jpg";
        if (img.startsWith("http") || img.startsWith("./") || img.startsWith("/")) return img;
        return `https://indiantribe.brandmindz.com/routes/uploads/products/${img}`;
    });

    if (fullImages.length === 0) fullImages.push("assets/images/no-image.jpg");

    if (listImg) {
        listImg.innerHTML = "";
        // Design has 4 slots
        for (let i = 0; i < 4; i++) {
            const src = fullImages[i] || fullImages[0];
            listImg.innerHTML += `
                <div class="bg-img w-full aspect-[3/4] max-md:w-[150px] max-md:flex-shrink-0 rounded-[20px] overflow-hidden md:mt-6">
                    <img src="${src}" alt="${product.name}" class="w-full h-full object-cover" onerror="this.src='assets/images/no-image.jpg'" />
                </div>
            `;
        }
    }

    // Text Info
    const nameEl = modalMain.querySelector(".product-infor .name");
    if (nameEl) nameEl.textContent = product.name || "";

    const categoryEl = modalMain.querySelector(".product-infor .list-category");
    if (categoryEl) categoryEl.textContent = product.category_name || product.category || "";

    const price = product.price || 0;
    const oldPrice = product.origin_price || product.oldPrice || 0;

    const priceEl = modalMain.querySelector(".product-infor .product-price");
    if (priceEl) priceEl.textContent = `₹${parseFloat(price).toLocaleString('en-IN')}`;

    const oldPriceEl = modalMain.querySelector(".product-infor .product-origin-price del");
    if (oldPriceEl) {
        if (oldPrice > price) {
            oldPriceEl.textContent = `₹${parseFloat(oldPrice).toLocaleString('en-IN')}`;
            oldPriceEl.parentElement.style.display = "block";
        } else {
            oldPriceEl.textContent = "";
            oldPriceEl.parentElement.style.display = "none";
        }
    }

    const saleEl = modalMain.querySelector(".product-infor .product-sale");
    if (saleEl) {
        if (oldPrice > price) {
            const discount = Math.round(((oldPrice - price) / oldPrice) * 100);
            saleEl.textContent = `-${discount}%`;
            saleEl.style.display = "inline-block";
        } else {
            saleEl.style.display = "none";
        }
    }

    const bestSellerTag = modalMain.querySelector(".product-infor .product-best-seller");
    if (bestSellerTag) {
        // is_best_seller can be 1 (string or number) or true/false
        const isBestSeller = product.is_best_seller === 1 || product.is_best_seller === "1" || product.is_best_seller === true;
        bestSellerTag.style.display = isBestSeller ? "block" : "none";
    }

    // 4. Set Product IDs for Sync
    const productIdStr = String(product.id || product.product_id || "");
    const wishlistBtn = modalMain.querySelector(".quick-view-wishlist-btn");
    if (wishlistBtn) wishlistBtn.dataset.productId = productIdStr;

    const addCartBtn = modalMain.querySelector(".add-cart-btn");
    if (addCartBtn) addCartBtn.dataset.productId = productIdStr;

    // 5. Wishlist & Cart Status Sync using global UI sync
    if (window.updateProductUI) {
        window.updateProductUI(productIdStr);
    }

    const descEl = modalMain.querySelector(".product-infor .desc");
    if (descEl) descEl.textContent = product.description || product.product_description || "No description available.";

    // Dynamic Delivery Date (7-10 days from now)
    const deliveryEl = modalMain.querySelector(".delivery-date");
    if (deliveryEl) {
        const today = new Date();
        const minDate = new Date(today);
        minDate.setDate(today.getDate() + 7);
        const maxDate = new Date(today);
        maxDate.setDate(today.getDate() + 10);

        const options = { day: 'numeric', month: 'short' };
        const minFormatted = minDate.toLocaleDateString('en-GB', options);
        const maxFormatted = maxDate.toLocaleDateString('en-GB', options);

        deliveryEl.textContent = `${minFormatted} - ${maxFormatted}`;
    }

    // Rating (Simplified)
    const starsContainer = modalMain.querySelector(".product-infor .rate");
    if (starsContainer) {
        const rating = parseFloat(product.average_rating || 0);
        let starsHtml = "";
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) starsHtml += '<i class="ph-fill ph-star text-sm text-yellow"></i>';
            else if (i - 0.5 <= rating) starsHtml += '<i class="ph-fill ph-star-half text-sm text-yellow"></i>';
            else starsHtml += '<i class="ph-bold ph-star text-sm text-yellow"></i>';
        }
        starsContainer.innerHTML = starsHtml;

        const reviewSpan = modalMain.querySelector(".product-infor .caption1.text-secondary");
        if (reviewSpan) reviewSpan.textContent = `(${product.total_reviews || 0} reviews)`;
    }

    // Reset Quantity & Setup Listeners
    const qtyContainer = modalMain.querySelector(".choose-quantity");
    const qtyDisplay = modalMain.querySelector(".choose-quantity .quantity");
    if (qtyDisplay) {
        qtyDisplay.textContent = "1";

        const minusBtn = qtyContainer.querySelector(".ph-minus");
        const plusBtn = qtyContainer.querySelector(".ph-plus");

        if (minusBtn) {
            minusBtn.onclick = (e) => {
                e.stopPropagation();
                let val = parseInt(qtyDisplay.textContent);
                if (val > 1) qtyDisplay.textContent = val - 1;
            };
        }
        if (plusBtn) {
            plusBtn.onclick = (e) => {
                e.stopPropagation();
                let val = parseInt(qtyDisplay.textContent);
                qtyDisplay.textContent = val + 1;
            };
        }
    }

    // Buy It Now Button Logic (WhatsApp Redirect)
    const buyNowBtn = modalMain.querySelector(".button-block a, .button-block button");
    if (buyNowBtn) {
        // Change from <a> to <button> or just avoid default link behavior
        buyNowBtn.setAttribute('href', 'javascript:void(0)');
        buyNowBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const qty = qtyDisplay ? qtyDisplay.textContent : "1";
            const priceText = modalMain.querySelector(".product-infor .product-price")?.textContent || "";
            const cleanPrice = priceText.replace(/[₹, \s]/g, '').trim();

            if (window.buyNowWhatsApp) {
                // Pass current weight if we can find it (e.g. from description or title, but usually not in Quick View yet)
                window.buyNowWhatsApp(product, qty, null, cleanPrice);
            } else {
                window.location.href = 'checkout.html';
            }
        };
    }

    // Add to Cart Button Logic
    if (addCartBtn) {
        // ID already set above for sync
    }

    // Setup Close Buttons
    const modalBlock = document.querySelector(".modal-quickview-block");
    const closeBtns = modalMain.querySelectorAll(".close-btn");
    closeBtns.forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            modalBlock.classList.remove("open");
            modalMain.classList.remove("open");
            document.body.style.overflow = "";
        };
    });

    // Close on backdrop click (Re-assign to be sure)
    modalBlock.onclick = (e) => {
        if (e.target === modalBlock) {
            modalBlock.classList.remove("open");
            modalMain.classList.remove("open");
            document.body.style.overflow = "";
        }
    };
}

// Export for window
window.openQuickView = openQuickView;
