// BrainMindz/Indian Tribe/js/cart.js

const API_BASE_URL = "https://indiantribe.brandmindz.com/routes/auth/shop";

document.addEventListener("DOMContentLoaded", () => {
    fetchCartItems();
    setupCartPageDelegation();
});

/**
 * Event delegation for the cart page.
 * Instead of inline onclick handlers (which break when icon libraries replace <i> elements),
 * we listen for clicks on the container and match by data attributes.
 */
function setupCartPageDelegation() {
    const container = document.getElementById("cart-items-container");
    if (!container) return;

    container.addEventListener("click", async (e) => {
        const target = e.target;

        // --- Quantity Decrease ---
        const minusBtn = target.closest("[data-action='qty-minus']");
        if (minusBtn) {
            e.preventDefault();
            e.stopPropagation();
            const productId = parseInt(minusBtn.dataset.productId);
            const currentQty = parseInt(minusBtn.dataset.currentQty);
            if (productId && currentQty > 1) {
                await handleUpdateQuantity(productId, -1, minusBtn);
            }
            return;
        }

        // --- Quantity Increase ---
        const plusBtn = target.closest("[data-action='qty-plus']");
        if (plusBtn) {
            e.preventDefault();
            e.stopPropagation();
            const productId = parseInt(plusBtn.dataset.productId);
            if (productId) {
                await handleUpdateQuantity(productId, 1, plusBtn);
            }
            return;
        }

        // --- Delete Item ---
        const deleteBtn = target.closest("[data-action='delete-item']");
        if (deleteBtn) {
            e.preventDefault();
            e.stopPropagation();
            const cartId = parseInt(deleteBtn.dataset.cartId);
            if (cartId) {
                await handleRemoveFromCart(cartId, deleteBtn);
            }
            return;
        }
    });
}

async function fetchCartItems() {
    const userId = localStorage.getItem("user_id");

    if (!userId) {
        // Handle guest or redirect
        console.warn("No user_id found in localStorage. Redirecting to login or showing empty.");
        // window.location.href = "login.html"; 
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/get_cart.php?user_id=${userId}`);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const cartContainer = document.getElementById("cart-items-container");
        const subtotalEl = document.getElementById("cart-subtotal");
        const totalEl = document.getElementById("cart-total");

        if (!cartContainer) return;

        cartContainer.innerHTML = ""; // Clear loader

        let items = [];
        // Handle different possible API responses
        if (Array.isArray(data)) {
            items = data;
        } else if (data.data && Array.isArray(data.data)) {
            items = data.data;
        } else if (data.cart && Array.isArray(data.cart)) {
            items = data.cart;
        } else if (data.cart_items && Array.isArray(data.cart_items)) {
            items = data.cart_items;
        }

        if (items.length === 0) {
            cartContainer.innerHTML = `<div class="text-center py-10">Your cart is empty.</div>`;
            if (subtotalEl) subtotalEl.textContent = "0";
            if (totalEl) totalEl.textContent = "0";
            return;
        }

        let subtotal = 0;

        items.forEach(item => {
            const price = parseFloat(item.price || item.product_price || 0);
            const qty = parseInt(item.quantity || item.qty || item.quantityPurchase || 1);
            const lineTotal = price * qty;
            subtotal += lineTotal;

            const image = item.image || item.product_image || "assets/images/no-image.jpg";
            const name = item.name || item.product_name || "Product";
            const itemCartId = item.cart_id || item.id;
            const itemProductId = item.product_id || item.id;

            // Use data-* attributes for event delegation instead of inline onclick
            const html = `
            <div class="bg-white border border-line rounded-lg mb-3" data-cart-row-id="${itemCartId}">
                <div class="flex items-center py-4 px-4 gap-4">
                     <div class="w-1/2 flex items-center gap-4">
                        <div class="bg-img md:w-[100px] w-20 aspect-[3/4] rounded-lg overflow-hidden flex-shrink-0">
                             <img src="${image}" alt="${name}" class="w-full h-full object-cover rounded-lg">
                        </div>
                        <div>
                             <div class="text-title truncate max-w-[200px]" title="${name}">${name}</div>
                        </div>
                     </div>
                     <div class="w-1/12 text-center">
                        <div class="text-title">₹${price}</div>
                     </div>
                     <div class="w-1/6 text-center">
                         <div class="quantity-block bg-surface p-2 flex items-center justify-between rounded-lg border border-line w-[100px] mx-auto">
                            <span class="cursor-pointer qty-btn" data-action="qty-minus" data-product-id="${itemProductId}" data-current-qty="${qty}">
                                <i class="ph-bold ph-minus"></i>
                            </span>
                            <div class="quantity font-semibold">${qty}</div>
                            <span class="cursor-pointer qty-btn" data-action="qty-plus" data-product-id="${itemProductId}" data-current-qty="${qty}">
                                <i class="ph-bold ph-plus"></i>
                            </span>
                         </div>
                     </div>
                     <div class="w-1/6 text-center">
                        <div class="text-title">₹${lineTotal}</div>
                     </div>
                     <div class="w-1/12 text-center">
                        <span class="cursor-pointer delete-btn hover:text-red-500" data-action="delete-item" data-cart-id="${itemCartId}">
                            <i class="ph ph-trash text-xl"></i>
                        </span>
                     </div>
                </div>
            </div>
            `;
            cartContainer.insertAdjacentHTML("beforeend", html);
        });

        if (subtotalEl) subtotalEl.textContent = subtotal.toFixed(2);
        if (totalEl) totalEl.textContent = subtotal.toFixed(2);

        // Save total for checkout
        saveCartTotal();

    } catch (error) {
        console.error("Cart Fetch Error:", error);
        const cartContainer = document.getElementById("cart-items-container");
        if (cartContainer) cartContainer.innerHTML = `<div class="text-center text-red-500 py-10">Failed to load cart. Please try again later.</div>`;
    }
}

/**
 * Update quantity in cart (cart page specific)
 * Calls the existing add_to_cart.php with +1 or -1 deltas to avoid 404 issues.
 */
async function handleUpdateQuantity(productId, delta, btnEl) {
    const userId = localStorage.getItem("user_id");
    if (!userId) return;

    // Find the cart row containing this button
    const row = btnEl ? btnEl.closest("[data-cart-row-id]") : null;
    if (!row) {
        // Fallback to old behavior if row not found
        return handleUpdateQuantityFallback(productId, delta, btnEl);
    }

    // ── Optimistic UI: update instantly ──
    const qtyEl = row.querySelector(".quantity");
    const minusBtn = row.querySelector("[data-action='qty-minus']");
    const plusBtn = row.querySelector("[data-action='qty-plus']");
    const oldQty = parseInt(qtyEl.textContent) || 1;
    const newQty = oldQty + delta;

    // Don't allow going below 1
    if (newQty < 1) return;

    // Disable both buttons immediately to prevent rapid double-clicks
    if (minusBtn) minusBtn.style.pointerEvents = "none";
    if (plusBtn) plusBtn.style.pointerEvents = "none";

    // Update quantity display instantly
    qtyEl.textContent = newQty;

    // Update data attributes on both buttons so next click has correct currentQty
    if (minusBtn) minusBtn.dataset.currentQty = newQty;
    if (plusBtn) plusBtn.dataset.currentQty = newQty;

    // Update line total instantly
    // Row inner structure: flex > [0]=product, [1]=price, [2]=qty, [3]=total, [4]=delete
    const flexRow = row.querySelector(".flex.items-center");
    const columns = flexRow ? flexRow.children : [];
    const priceCol = columns[1]; // w-1/12 price column
    const totalCol = columns[3]; // w-1/6 line total column
    const priceText = priceCol?.querySelector(".text-title");
    const lineTotalEl = totalCol?.querySelector(".text-title");
    if (priceText && lineTotalEl) {
        const unitPrice = parseFloat(priceText.textContent.replace(/[₹,]/g, "")) || 0;
        lineTotalEl.textContent = "₹" + (unitPrice * newQty);
    }

    // Recalculate and update subtotal/total instantly
    recalcCartTotals();

    // ── Background API call ──
    try {
        const response = await fetch(`${API_BASE_URL}/add_to_cart.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                product_id: productId,
                quantity: delta,
                user_id: userId
            })
        });

        const data = await response.json();
        if (data.success || data.status === "success") {
            // Sync header badge & mini-cart silently
            if (window.IndianTribeState) {
                window.IndianTribeState.updateCart();
            }
            saveCartTotal();
        } else {
            // API failed — revert UI
            qtyEl.textContent = oldQty;
            if (minusBtn) minusBtn.dataset.currentQty = oldQty;
            if (plusBtn) plusBtn.dataset.currentQty = oldQty;
            if (priceText && lineTotalEl) {
                const unitPrice = parseFloat(priceText.textContent.replace(/[₹,]/g, "")) || 0;
                lineTotalEl.textContent = "₹" + (unitPrice * oldQty);
            }
            recalcCartTotals();
            alert(data.message || "Failed to update quantity");
        }
    } catch (error) {
        console.error("Update Qty Error:", error);
        // Network error — revert UI
        qtyEl.textContent = oldQty;
        if (minusBtn) minusBtn.dataset.currentQty = oldQty;
        if (plusBtn) plusBtn.dataset.currentQty = oldQty;
        if (priceText && lineTotalEl) {
            const unitPrice = parseFloat(priceText.textContent.replace(/[₹,]/g, "")) || 0;
            lineTotalEl.textContent = "₹" + (unitPrice * oldQty);
        }
        recalcCartTotals();
        alert("Network error. Could not update quantity.");
    } finally {
        // Re-enable buttons
        if (minusBtn) minusBtn.style.pointerEvents = "";
        if (plusBtn) plusBtn.style.pointerEvents = "";
    }
}

/**
 * Recalculate cart subtotal and total from all visible rows (no API call).
 */
function recalcCartTotals() {
    const container = document.getElementById("cart-items-container");
    if (!container) return;

    let subtotal = 0;
    container.querySelectorAll("[data-cart-row-id]").forEach(row => {
        // Row inner structure: flex > [0]=product, [1]=price, [2]=qty, [3]=total, [4]=delete
        const flexRow = row.querySelector(".flex.items-center");
        const totalCol = flexRow ? flexRow.children[3] : null;
        const lineTotalEl = totalCol?.querySelector(".text-title");
        if (lineTotalEl) {
            subtotal += parseFloat(lineTotalEl.textContent.replace(/[₹,]/g, "")) || 0;
        }
    });

    const subtotalEl = document.getElementById("cart-subtotal");
    const totalEl = document.getElementById("cart-total");
    if (subtotalEl) subtotalEl.textContent = subtotal.toFixed(2);
    if (totalEl) totalEl.textContent = subtotal.toFixed(2);
}

/**
 * Fallback for when the row can't be found (uses full re-fetch).
 */
async function handleUpdateQuantityFallback(productId, delta, btnEl) {
    const userId = localStorage.getItem("user_id");
    if (!userId) return;
    if (btnEl) btnEl.style.pointerEvents = "none";

    try {
        const response = await fetch(`${API_BASE_URL}/add_to_cart.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                product_id: productId,
                quantity: delta,
                user_id: userId
            })
        });

        const data = await response.json();
        if (data.success || data.status === "success") {
            await fetchCartItems();
            if (window.IndianTribeState) {
                window.IndianTribeState.updateCart();
            }
            if (typeof updateHeaderCart === "function") updateHeaderCart();
        } else {
            alert(data.message || "Failed to update quantity");
        }
    } catch (error) {
        console.error("Update Qty Error:", error);
        alert("Network error. Could not update quantity.");
    } finally {
        if (btnEl) btnEl.style.pointerEvents = "";
    }
}

/**
 * Remove item from cart (cart page specific)
 * Uses a unique function name to avoid conflict with add-to-cart-shared.js
 */
async function handleRemoveFromCart(cartId, btnEl) {
    if (!confirm("Are you sure you want to remove this item?")) return;

    const userId = localStorage.getItem("user_id");
    if (!userId) return;

    // Animate the row for instant visual feedback
    const row = btnEl ? btnEl.closest("[data-cart-row-id]") : null;
    if (row) {
        row.style.transition = "all 0.4s ease";
        row.style.opacity = "0.5";
        row.style.pointerEvents = "none";
    }

    try {
        const response = await fetch(`${API_BASE_URL}/delete_cart.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: cartId,
                user_id: userId
            })
        });

        const data = await response.json();
        if (data.success || data.status === "success") {
            // Slide-out animation before re-rendering
            if (row) {
                row.style.opacity = "0";
                row.style.transform = "translateX(-30px)";
                row.style.maxHeight = row.scrollHeight + "px";
                // Wait for animation, then collapse height
                await new Promise(resolve => setTimeout(resolve, 300));
                row.style.maxHeight = "0";
                row.style.marginBottom = "0";
                row.style.paddingTop = "0";
                row.style.paddingBottom = "0";
                row.style.overflow = "hidden";
                await new Promise(resolve => setTimeout(resolve, 200));
            }

            // Refresh the full cart page UI immediately
            await fetchCartItems();
            // Also sync the header badge & mini-cart via state manager
            if (window.IndianTribeState) {
                window.IndianTribeState.updateCart();
            }
            if (typeof updateHeaderCart === "function") updateHeaderCart();
            if (typeof fetchMiniCart === "function") fetchMiniCart(userId);
        } else {
            // Revert the row animation on failure
            if (row) {
                row.style.opacity = "1";
                row.style.pointerEvents = "";
            }
            alert(data.message || "Failed to remove item");
        }
    } catch (error) {
        console.error("Remove from Cart Error:", error);
        // Revert the row animation on error
        if (row) {
            row.style.opacity = "1";
            row.style.pointerEvents = "";
        }
        alert("Network error. Could not remove item.");
    }
}

// Keep the old function names as wrappers for backward compatibility
// (in case any other page still calls them directly)
async function updateQuantity(productId, delta) {
    await handleUpdateQuantity(productId, delta, null);
}

async function removeFromCart(cartId) {
    await handleRemoveFromCart(cartId, null);
}

function saveCartTotal() {
    const totalEl = document.getElementById("cart-total");
    const total = totalEl ? totalEl.textContent.replace(/[^\d.]/g, '') : "0.00";
    localStorage.setItem("cart_total", total);
}

async function proceedToWhatsApp() {
    const userId = localStorage.getItem("user_id");

    if (!userId) {
        alert("Please login to proceed with your order.");
        window.location.href = "login.html";
        return;
    }

    // Redirect to the checkout page
    window.location.href = "checkout.html";
}
