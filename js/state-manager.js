/**
 * State Manager for Indian Tribe Frontend
 * Manages global state for cart and wishlist, provides helpers, and emits events.
 */

window.IndianTribeState = (function () {
    const state = {
        cartItems: [],
        wishlistItems: [],
        initialized: false
    };

    // Use global base if available (set in index.html), otherwise production fallback
    const API_BASE = window.SHOP_API_BASE || "https://indiantribe.brandmindz.com/routes/auth/shop";

    /**
     * Fetch initial state from server
     */
    async function init() {
        const userId = localStorage.getItem("user_id");
        if (!userId) return;

        try {
            await Promise.all([
                fetchCart(userId),
                fetchWishlist(userId)
            ]);
            state.initialized = true;
            console.log("State Manager Initialized", state);

            // Initial sync
            broadcast('cart:updated', state.cartItems);
            broadcast('wishlist:updated', state.wishlistItems);
            broadcast('state:ready', state);
        } catch (err) {
            console.error("State Manager Init Error:", err);
        }
    }

    async function fetchCart(userId) {
        const res = await fetch(`${API_BASE}/get_cart.php?user_id=${userId}`);
        const data = await res.json();
        // Backend returns cart items in data.cart or as the main array
        state.cartItems = data.cart || (Array.isArray(data) ? data : []);
        return state.cartItems;
    }

    async function fetchWishlist(userId) {
        const res = await fetch(`${API_BASE}/wishlist.php?action=list&user_id=${userId}`);
        const data = await res.json();
        // Backend returns wishlist items in data.products
        state.wishlistItems = (data.data && data.data.products) ? data.data.products : [];
        return state.wishlistItems;
    }

    /**
     * Helper to check if product is in cart
     */
    function isInCart(productId) {
        return state.cartItems.some(item => String(item.product_id || item.id) === String(productId));
    }

    /**
     * Helper to check if product is in wishlist
     */
    function isInWishlist(productId) {
        return state.wishlistItems.some(item => String(item.product_id || item.id) === String(productId));
    }

    /**
     * Broadcast events to the window
     */
    function broadcast(event, data) {
        window.dispatchEvent(new CustomEvent(event, { detail: data }));
    }

    /**
     * Update methods to be called after API success
     */
    async function updateCart() {
        const userId = localStorage.getItem("user_id");
        if (!userId) return;
        await fetchCart(userId);
        broadcast('cart:updated', state.cartItems);
    }

    async function updateWishlist() {
        const userId = localStorage.getItem("user_id");
        if (!userId) return;
        await fetchWishlist(userId);
        broadcast('wishlist:updated', state.wishlistItems);
    }

    // Auto-init if logged in
    document.addEventListener("DOMContentLoaded", () => {
        const cachedUserId = localStorage.getItem("user_id");
        if (cachedUserId) {
            init();
        }
    });

    return {
        init,
        updateCart,
        updateWishlist,
        isInCart,
        isInWishlist,
        getState: () => ({ ...state })
    };
})();
