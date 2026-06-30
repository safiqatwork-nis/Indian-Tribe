// Shared Add to Cart Functionality
const CART_API_BASE = "https://indiantribe.brandmindz.com/routes/auth/shop";

/**
 * Add product to cart
 * @param {string|number} productId - The product ID
 * @param {HTMLElement} btn - The button element (optional, for UI feedback)
 * @param {number} quantity - Quantity to add (default: 1)
 * @returns {Promise<boolean>} - Success status
 */
async function addProductToCart(productId, btn = null, quantity = 1) {
    const userId = localStorage.getItem("user_id");

    if (!userId) {
        showToast("Login Required", "Please login to add items to cart.", "info");
        setTimeout(() => window.location.href = "login.html", 1500);
        return false;
    }

    // UI feedback / Loading state
    if (btn) {
        btn.disabled = true;
        btn.dataset.originalHtml = btn.innerHTML;

        if (btn.classList.contains('boutique-cart-btn')) {
            // Boutique specific trolley animation
            btn.innerHTML = '<i class="ph ph-shopping-cart-simple boutique-trolley-anim"></i>';
        } else if (btn.classList.contains('w-10') || btn.classList.contains('w-8') || btn.classList.contains('w-[32px]')) {
            btn.innerHTML = '<i class="ph-bold ph-spinner animate-spin text-xl"></i>';
        } else {
            btn.innerHTML = '<i class="ph-bold ph-spinner animate-spin mr-2"></i> Adding...';
        }
    }

    const payload = {
        user_id: userId,
        product_id: productId,
        quantity: quantity
    };

    try {
        const response = await fetch(`${CART_API_BASE}/add_to_cart.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                user_id: userId,
                product_id: productId,
                quantity: quantity
            })
        });

        const data = await response.json();

        if (data.success || data.status === "success") {
            showToast("Success", "Added to cart!", "success");

            // Trigger state update
            if (window.IndianTribeState) {
                await window.IndianTribeState.updateCart();
            }

            // Open modal popup for instant feedback
            const cartModal = document.querySelector(".modal-cart-block");
            const cartMain = cartModal ? cartModal.querySelector(".modal-cart-main") : null;
            if (cartModal && cartMain) {
                cartModal.classList.add("open");
                cartMain.classList.add("open");
                document.body.style.overflow = "hidden";
            }

            return true;
        } else {
            showToast("Error", data.message || "Failed to add to cart.", "error");
            return false;
        }
    } catch (error) {
        console.error("Add to Cart Error:", error);
        showToast("Error", "Network error. Please try again.", "error");
        return false;
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = btn.dataset.originalHtml;
        }
    }
}

/**
 * Remove item from cart
 */
async function removeFromCart(cartId, productId, btn = null) {
    const userId = localStorage.getItem("user_id");
    if (!userId) return;

    const row = btn ? btn.closest("tr") : null;
    let success = false;

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="ph-bold ph-spinner animate-spin"></i>';
    }

    try {
        const fullUrl = `${CART_API_BASE}/delete_cart.php`;
        console.log(`Fetching: ${fullUrl} with Data:`, { id: cartId, user_id: userId });

        const response = await fetch(fullUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: cartId,
                user_id: userId
            })
        });

        const data = await response.json();
        console.log("Delete API Response:", data);

        if (data.success) {
            success = true;
            // Animation for row removal
            if (row) {
                row.style.transition = "all 0.5s ease";
                row.style.opacity = "0";
                row.style.transform = "translateX(-20px)";

                // Wait for animation to finish before updating state
                await new Promise(resolve => setTimeout(resolve, 500));
            }

            if (typeof showToast === "function") {
                showToast("Removed", "Item removed from cart.", "info");
            } else {
                console.warn("showToast function not found.");
            }

            // Trigger state update (which will re-render and remove the row from DOM)
            if (window.IndianTribeState) {
                await window.IndianTribeState.updateCart();
            }

            // Also refresh the main cart page if fetchCartItems exists
            if (typeof fetchCartItems === "function") {
                await fetchCartItems();
            }

            return true;
        } else {
            if (typeof showToast === "function") {
                showToast("Error", data.message || "Failed to remove item.", "error");
            }
            return false;
        }
    } catch (error) {
        console.error("Remove from Cart Error:", error);
        if (typeof showToast === "function") {
            showToast("Network Error", "Could not reach the server.", "error");
        }
        return false;
    } finally {
        if (btn && !success) { // Only reset if it didn't succeed (otherwise row is gone)
            btn.disabled = false;
            btn.innerHTML = '<i class="ph-bold ph-trash text-lg"></i>';
        }
    }
}


/**
 * Setup Event Delegations
 */
function setupCartDelegations() {
    console.log("Setting up Cart Delegations (Capture Phase)...");

    // We use capture: true to ensure we catch clicks even if other scripts try to stop propagation
    document.addEventListener("click", async (e) => {
        const target = e.target;
        console.log("[GLOBAL CLICK]", target);

        // 1. ADD TO CART
        const addBtn = target.closest(".add-cart-btn-dynamic, .add-cart-btn, [data-add-to-cart]");
        if (addBtn && !addBtn.classList.contains('remove-cart-item')) {
            console.log("Add to Cart detected:", addBtn);
            e.preventDefault();
            e.stopPropagation();

            const productId = addBtn.dataset.productId || addBtn.closest("[data-product-id]")?.dataset.productId || addBtn.closest(".product-item")?.dataset.item;

            if (productId) {
                let quantity = 1;
                const context = addBtn.closest(".modal-quickview-main, .product-item, .product-container");
                if (context) {
                    const qtyEl = context.querySelector(".quantity");
                    if (qtyEl) {
                        if (qtyEl.tagName === 'INPUT') {
                            quantity = parseInt(qtyEl.value) || 1;
                        } else {
                            quantity = parseInt(qtyEl.textContent) || 1;
                        }
                    }
                }
                await addProductToCart(productId, addBtn, quantity);
            }
            return;
        }

        // 2. REMOVE FROM CART
        const removeBtn = target.closest(".remove-cart-item");
        if (removeBtn) {
            console.log("Remove Button Click Identified:", removeBtn);
            e.preventDefault();
            e.stopPropagation();

            const cartId = removeBtn.dataset.cartId;
            const productId = removeBtn.dataset.productId;
            const userId = localStorage.getItem("user_id");

            console.log(`DELETION DATA - CartID: ${cartId}, ProductID: ${productId}, UserID: ${userId}`);

            if (!userId) {
                console.error("Deletion Aborted: No user_id in localStorage.");
                if (typeof showToast === "function") showToast("Error", "Session expired. Please login again.", "error");
                return;
            }

            if (cartId) {
                console.log("Proceeding to removeFromCart...");
                await removeFromCart(cartId, productId, removeBtn);
            } else {
                console.warn("Deletion Aborted: data-cart-id is missing.");
                console.log("Button Source:", removeBtn.outerHTML);
            }
            return;
        }
    }, true); // Important: capture phase

    console.log("Cart Delegations Active.");
}

// Export functions and setup
window.addProductToCart = addProductToCart;
window.removeFromCart = removeFromCart;

/**
 * Redirect to WhatsApp with product details
 * @param {Object} product - Product data object
 * @param {number|string} quantity - Quantity (number of units)
 * @param {string} weight - Selected weight/variant (optional)
 * @param {number|string} overridePrice - Specific price for variant (optional)
 */
async function buyNowWhatsApp(product, quantity = 1, weight = null, overridePrice = null) {
    if (!product) return;

    const phoneNumber = "919003123003"; // Indian Tribe WhatsApp number
    const productName = product.name || "Product";
    const productPrice = overridePrice !== null ? overridePrice : (product.price || 0);
    const productId = product.id || "N/A";
    const userId = localStorage.getItem("user_id");

    // ─── Record Order Intent in Backend ───
    if (userId && productId !== "N/A") {
        try {
            await fetch(`${CART_API_BASE}/place_order.php`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "direct_insert",
                    user_id: userId,
                    product_id: productId,
                    quantity: quantity,
                    price: productPrice
                })
            });
        } catch (error) {
            console.error("Failed to record WhatsApp order intent:", error);
            // Non-blocking: continue to WhatsApp even if API fails
        }
    }

    // Construct product URL
    const baseUrl = window.location.origin + window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/'));
    const productUrl = `${baseUrl}/updated_shop.html?id=${productId}`;

    let message = `Hi Indian Tribe, I'm interested in buying:
*Product:* ${productName}`;

    if (weight) {
        message += `\n*Weight:* ${weight}`;
    }

    message += `\n*Price:* ₹${Number(productPrice).toLocaleString('en-IN')}
*Units:* ${quantity}
*Link:* ${productUrl}`;

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    window.open(whatsappUrl, '_blank');
}

window.buyNowWhatsApp = buyNowWhatsApp;

// Ensure setup runs even if DOMContentLoaded already fired
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupCartDelegations);
} else {
    setupCartDelegations();
}
