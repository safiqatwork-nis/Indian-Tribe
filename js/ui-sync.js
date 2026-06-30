/**
 * UI Sync Handler
 * Listens for state changes and updates all relevant UI components.
 */

(function () {
    // Listen for state changes
    window.addEventListener('cart:updated', (e) => {
        const cartItems = e.detail;
        updateCartBadges(cartItems);
        updateCartButtons(cartItems);
        renderMiniCartPopup(cartItems);
    });

    window.addEventListener('wishlist:updated', (e) => {
        const wishlistItems = e.detail;
        updateWishlistBadges(wishlistItems);
        updateWishlistButtons(wishlistItems);
        renderWishlistPopup(wishlistItems);
    });

    function updateCartBadges(items) {
        const count = items.reduce((acc, item) => acc + (parseInt(item.quantity) || 1), 0);
        document.querySelectorAll(".cart-quantity").forEach(el => el.textContent = count);
    }

    function updateWishlistBadges(items) {
        const count = items.length;
        document.querySelectorAll(".wishlist-quantity").forEach(el => el.textContent = count);
    }

    function updateCartButtons(items) {
        const cartIds = items.map(item => String(item.product_id || item.id));
        document.querySelectorAll("[data-product-id]").forEach(card => {
            const productId = String(card.dataset.productId);
            const cartBtn = card.querySelector(".add-cart-btn-dynamic");
            if (cartBtn) {
                // Icon-only buttons (mts slider, bp-card) — only update icon, never innerHTML
                const isIconOnly = cartBtn.classList.contains('mts-icon-btn')
                    || cartBtn.classList.contains('bp-card-cart-btn')
                    || cartBtn.classList.contains('mini-card-cart-icon-btn')
                    || cartBtn.classList.contains('boutique-cart-btn')
                    || cartBtn.classList.contains('w-8')
                    || cartBtn.classList.contains('w-[32px]');

                if (cartIds.includes(productId)) {
                    cartBtn.classList.add("added");
                    const icon = cartBtn.querySelector("i");
                    if (icon) {
                        icon.className = "ph-fill ph-shopping-cart-simple";
                        icon.style.color = "#228B22";
                    }
                    if (!isIconOnly) {
                        cartBtn.innerHTML = '<i class="ph-bold ph-check-circle"></i> Added';
                    }
                } else {
                    cartBtn.classList.remove("added");
                    const icon = cartBtn.querySelector("i");
                    if (icon) {
                        icon.className = "ph ph-shopping-cart-simple";
                        icon.style.color = "";
                    }
                    if (!isIconOnly) {
                        cartBtn.innerHTML = 'Add to Cart';
                    }
                }
            }
        });
    }

    function updateWishlistButtons(items) {
        const wishlistIds = items.map(item => String(item.product_id || item.id));
        document.querySelectorAll("[data-product-id]").forEach(card => {
            const productId = String(card.dataset.productId);
            const wishlistBtn = card.querySelector(".add-wishlist-btn-dynamic, .add-wishlist-btn");
            if (wishlistBtn) {
                const icon = wishlistBtn.querySelector("i");
                if (wishlistIds.includes(productId)) {
                    wishlistBtn.classList.add("active");
                    if (icon) {
                        icon.className = "ph-fill ph-heart";
                        // All wishlist buttons get a red heart when active
                        if (wishlistBtn.classList.contains('mini-card-wishlist-top')) {
                            icon.style.color = "#FFFFFF"; // white on green bg
                        } else {
                            icon.style.color = "#e74c3c";
                        }
                    }
                } else {
                    wishlistBtn.classList.remove("active");
                    if (icon) {
                        icon.className = "ph ph-heart";
                        icon.style.color = "";
                    }
                }
            }
        });
    }

    function renderMiniCartPopup(items) {
        const container = document.getElementById("mini-cart-product-list");
        const subtotalEl = document.getElementById("mini-cart-subtotal");
        if (!container) return;

        if (items.length === 0) {
            container.innerHTML = '<tr><td colspan="5" class="py-10 text-center text-secondary">Your cart is empty.</td></tr>';
            if (subtotalEl) subtotalEl.textContent = "₹0.00";
            return;
        }

        let subtotal = 0;
        container.innerHTML = items.map(item => {
            const price = parseFloat(item.price || item.product_price || 0);
            const qty = parseInt(item.quantity || 1);
            const lineTotal = price * qty;
            subtotal += lineTotal;

            // Robust image resolution
            const IMG_BASE = "https://indiantribe.brandmindz.com/routes/uploads/products/";
            let img = item.image || item.product_image || (item.images && item.images[0]) || "assets/images/product/1000x1000.png";
            if (img && !img.startsWith('http') && !img.startsWith('./') && !img.startsWith('/') && !img.startsWith('assets/')) {
                img = IMG_BASE + img;
            }


            const name = item.name || item.product_name || "Product";

            return `
                <tr class="border-b border-line" data-product-id="${item.product_id || item.id}">
                    <td class="py-4">
                        <div class="w-[60px] aspect-[3/4] rounded-lg overflow-hidden">
                            <img src="${img}" class="w-full h-full object-cover" onerror="this.src='./assets/images/product/1000x1000.png'">
                        </div>
                    </td>
                    <td class="py-4 px-2">
                        <div class="text-sm font-semibold">${name}</div>
                    </td>
                    <td class="py-4 text-center">
                        <div class="text-sm">${qty}</div>
                    </td>
                    <td class="py-4 text-right">
                        <div class="text-sm font-bold">₹${price}</div>
                    </td>
                    <td class="py-4 text-right">
                        <button class="remove-cart-item text-red-500 hover:text-red-700 transition" 
                                data-cart-id="${item.cart_id || item.id}" 
                                data-product-id="${item.product_id || item.id}">
                            <i class="ph-bold ph-trash text-lg"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        if (subtotalEl) subtotalEl.textContent = `₹${subtotal.toFixed(2)}`;
    }

    function renderWishlistPopup(items) {
        const container = document.getElementById("wishlist-product-list");
        if (!container) return;

        if (items.length === 0) {
            container.innerHTML = '<tr><td colspan="3" class="py-10 text-center text-secondary">Your wishlist is empty.</td></tr>';
            return;
        }

        container.innerHTML = items.map(item => {
            console.log("📸 [WishlistRender] Item Data:", item);
            const price = parseFloat(item.price || item.product_price || 0);

            // Robust image resolution
            const IMG_BASE = "https://indiantribe.brandmindz.com/routes/uploads/products/";
            let img = item.image || item.product_image || (item.images && item.images[0]) || "assets/images/product/1000x1000.png";
            if (img && !img.startsWith('http') && !img.startsWith('./') && !img.startsWith('/') && !img.startsWith('assets/')) {
                img = IMG_BASE + img;
            }

            const name = item.name || item.product_name || "Product";

            return `
                <tr class="border-b border-line">
                    <td class="py-4 px-6">
                        <div class="w-[60px] aspect-[3/4] rounded-lg overflow-hidden">
                            <img src="${img}" class="w-full h-full object-cover" onerror="this.src='./assets/images/product/1000x1000.png'">
                        </div>
                    </td>
                    <td class="py-4 px-6">
                        <div class="text-sm font-semibold">${name}</div>
                    </td>
                    <td class="py-4 px-6 text-right">
                        <div class="text-sm font-bold">₹${price}</div>
                    </td>
                    <td class="py-4 px-6 text-right">
                        <button class="remove-wishlist-item text-red-500 hover:text-red-700 transition" 
                                data-product-id="${item.product_id || item.id}">
                            <i class="ph-bold ph-trash text-lg"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Public methods for manual synchronization
     */
    window.updateProductUI = function (productId) {
        if (!window.IndianTribeState) return;
        const state = window.IndianTribeState.getState();

        const cartIds = state.cartItems.map(item => String(item.product_id || item.id));
        const wishlistIds = state.wishlistItems.map(item => String(item.product_id || item.id));

        // Helper: is this button icon-only? (never overwrite innerHTML)
        function isIconOnlyBtn(btn) {
            return btn.classList.contains('mts-icon-btn')
                || btn.classList.contains('bp-card-cart-btn')
                || btn.classList.contains('bp-card-wish')
                || btn.classList.contains('mini-card-cart-icon-btn')
                || btn.classList.contains('boutique-cart-btn')
                || btn.classList.contains('w-8')
                || btn.classList.contains('w-[32px]');
        }

        document.querySelectorAll(`[data-product-id="${productId}"]`).forEach(el => {
            // ---- Cart ----
            const cartBtn = el.matches(".add-cart-btn-dynamic, .btn-cart, .add-cart-btn, .quick-view-cart-btn")
                ? el
                : el.querySelector(".add-cart-btn-dynamic, .btn-cart, .add-cart-btn, .quick-view-cart-btn");
            if (cartBtn) {
                const iconOnly = isIconOnlyBtn(cartBtn);
                if (cartIds.includes(String(productId))) {
                    cartBtn.classList.add("added");
                    const icon = cartBtn.querySelector("i");
                    if (icon) {
                        icon.className = "ph-fill ph-shopping-cart-simple";
                        icon.style.color = iconOnly ? "#228B22" : "#FFFFFF";
                    }
                    if (!iconOnly) {
                        cartBtn.innerHTML = '<i class="ph-bold ph-check-circle"></i> Added';
                    }
                } else {
                    cartBtn.classList.remove("added");
                    const icon = cartBtn.querySelector("i");
                    if (icon) {
                        icon.className = "ph ph-shopping-cart-simple";
                        icon.style.color = "";
                    }
                    if (!iconOnly) {
                        cartBtn.innerHTML = 'Add to Cart';
                    }
                }
            }

            // ---- Wishlist ----
            const wishlistBtn = el.matches(".add-wishlist-btn-dynamic, .add-wishlist-btn, .wishlist-icon, .quick-view-wishlist-btn")
                ? el
                : el.querySelector(".add-wishlist-btn-dynamic, .add-wishlist-btn, .wishlist-icon, .quick-view-wishlist-btn");
            if (wishlistBtn) {
                const icon = wishlistBtn.querySelector("i");
                if (wishlistIds.includes(String(productId))) {
                    wishlistBtn.classList.add("active");
                    if (icon) {
                        icon.className = "ph-fill ph-heart";
                        icon.style.color = wishlistBtn.classList.contains('mini-card-wishlist-top') ? "#FFFFFF" : "#e74c3c";
                    }
                } else {
                    wishlistBtn.classList.remove("active");
                    if (icon) {
                        icon.className = "ph ph-heart";
                        icon.style.color = "";
                    }
                }
            }
        });
    };

    window.syncAllUI = function () {
        if (!window.IndianTribeState) return;
        const state = window.IndianTribeState.getState();
        updateCartBadges(state.cartItems);
        updateWishlistBadges(state.wishlistItems);
        updateCartButtons(state.cartItems);
        updateWishlistButtons(state.wishlistItems);
        renderMiniCartPopup(state.cartItems);
        renderWishlistPopup(state.wishlistItems);

        // Sync every product card on the page
        document.querySelectorAll("[data-product-id]").forEach(el => {
            window.updateProductUI(el.dataset.productId);
        });
    };

    // Auto-sync everything when state is ready
    window.addEventListener('state:ready', () => {
        window.syncAllUI();
    });

})();
