// Wishlist Quick View Handler - Production Ready Base
const WISHLIST_API_BASE = "https://indiantribe.brandmindz.com/routes/auth/shop/wishlist.php";
window.wishlistProductIds = [];

document.addEventListener("DOMContentLoaded", () => {
    setupWishlistHandlers();

    // Initial Counts & Cache
    const userId = localStorage.getItem("user_id");
    if (userId) {
        if (typeof fetchWishlistCount === 'function') fetchWishlistCount(userId);
        if (typeof fetchCartCount === 'function') fetchCartCount(userId);
        if (typeof updateWishlistCache === 'function') updateWishlistCache(userId);
    }
});

/**
 * Single delegated event handler for all wishlist-related buttons.
 * Handles:
 * - .add-wishlist-btn (static/standard)
 * - .quick-view-wishlist-btn (Quick View modal)
 * - .add-wishlist-btn-dynamic (Dynamic product cards / Shop Detail)
 */
function setupWishlistHandlers() {
    // Using window with capture phase (true) because some other scripts (like main.js) 
    // call e.stopPropagation() which prevents the click from reaching document.body.
    window.addEventListener("click", (e) => {
        const btn = e.target.closest(".add-wishlist-btn, .quick-view-wishlist-btn, .add-wishlist-btn-dynamic, .remove-wishlist-item, .remove-wishlist-btn");
        if (!btn) return;

        console.log("Wishlist Button Clicked (Captured):", btn.className);

        // If it's a remove button, we definitely want to handle it
        const isRemoveBtn = btn.classList.contains('remove-wishlist-item') || btn.classList.contains('remove-wishlist-btn');

        e.preventDefault();
        e.stopPropagation();

        // 1. Determine Product ID
        let productId = btn.dataset.productId;

        if (!productId) {
            // Check modal context
            const modalMain = btn.closest(".modal-quickview-main, .modal-wishlist-main");
            if (modalMain && modalMain.dataset.currentProductId) {
                productId = modalMain.dataset.currentProductId;
            }
        }

        if (!productId) {
            // Check parent row/card context
            const parent = btn.closest("[data-product-id], tr[data-product-id], .item[data-item]");
            if (parent) {
                productId = parent.dataset.productId || parent.getAttribute('data-item');
            }
        }

        console.log("Determined Product ID:", productId);

        if (!productId) {
            console.warn("Wishlist: Could not determine Product ID for button click.");
            return;
        }

        toggleWishlist(productId, btn);
    }, true);
}

/**
 * Add / Remove from wishlist
 */
async function toggleWishlist(productId, btn = null) {
    const userId = localStorage.getItem("user_id");
    console.log("toggleWishlist called", { userId, productId });

    if (!userId || userId === "null" || userId === "undefined") {
        console.warn("Wishlist: No User ID found in localStorage.");
        if (window.showToast) {
            showToast("Login Required", "Please login to manage your wishlist.", "info");
        } else {
            alert("Please login to manage your wishlist.");
        }
        setTimeout(() => window.location.href = "login.html", 1500);
        return;
    }

    if (!productId || productId === "null" || productId === "undefined") {
        console.error("Wishlist: Invalid Product ID.");
        return;
    }

    // Determine action (Check global cache if available)
    let isInWishlist = false;
    if (window.IndianTribeState && typeof window.IndianTribeState.isInWishlist === 'function') {
        isInWishlist = window.IndianTribeState.isInWishlist(productId);
    } else if (window.wishlistProductIds) {
        isInWishlist = window.wishlistProductIds.includes(String(productId));
    }

    const isRemoveBtn = btn && btn.classList.contains('remove-wishlist-item');
    const action = isRemoveBtn ? "remove" : (isInWishlist ? "remove" : "add");

    const fetchUrl = `${WISHLIST_API_BASE}?action=${action}&user_id=${userId}&product_id=${productId}`;
    console.log(`Wishlist Request: ${fetchUrl}`);

    // Optimistic UI update
    if (btn && !isRemoveBtn) {
        const icon = btn.querySelector("i");
        if (icon) {
            icon.className = action === "add" ? "ph-fill ph-heart text-[#FF4848] animate-pulse" : "ph ph-heart animate-pulse";
            if (action === "add") icon.style.color = "#FF4848";
            else icon.style.color = "";
        }
    } else if (btn && isRemoveBtn) {
        btn.innerHTML = '<i class="ph-bold ph-circle-notch animate-spin"></i>';
    }

    try {
        const response = await fetch(fetchUrl);
        const data = await response.json();
        console.log("Wishlist API Response:", data);

        if (data.success) {
            if (window.showToast) {
                showToast("Success", data.message || (action === "add" ? "Added to wishlist!" : "Removed from wishlist!"), "success");
            }

            // Trigger state update
            if (window.IndianTribeState && typeof window.IndianTribeState.updateWishlist === 'function') {
                await window.IndianTribeState.updateWishlist();
            }

            // Sync local cache
            const pIdStr = String(productId);
            if (action === "add") {
                if (!window.wishlistProductIds.includes(pIdStr)) window.wishlistProductIds.push(pIdStr);
            } else {
                window.wishlistProductIds = window.wishlistProductIds.filter(id => id !== pIdStr);
            }

            // If added, optionally show wishlist modal (if it exists on page)
            if (action === "add") {
                const wishlistModal = document.querySelector(".modal-wishlist-block");
                const wishlistMain = wishlistModal ? wishlistModal.querySelector(".modal-wishlist-main") : null;
                if (wishlistModal && wishlistMain) {
                    wishlistModal.classList.add("open");
                    wishlistMain.classList.add("open");
                    document.body.style.overflow = "hidden";
                }
            }
        } else {
            if (window.showToast) {
                showToast("Notice", data.message || "Failed to update wishlist.", "info");
            }
        }
    } catch (error) {
        console.error("Wishlist Error:", error);
    }
}

// Export
window.addToWishlist = toggleWishlist;
window.toggleWishlist = toggleWishlist;

