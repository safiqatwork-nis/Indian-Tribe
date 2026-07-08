// BrainMindz/Indian Tribe/js/checkout.js

const API_BASE_URL = "https://indiantribe.brandmindz.com/routes/auth/shop";

document.addEventListener("DOMContentLoaded", () => {
    verifyUserAndFetchCart();
});

async function verifyUserAndFetchCart() {
    const userId = localStorage.getItem("user_id");
    const urlParams = new URLSearchParams(window.location.search);
    const buyNowId = urlParams.get('id');
    const buyNowWeight = urlParams.get('weight');
    const buyNowPrice = urlParams.get('price');

    const listProductCheckout = document.querySelector(".checkout-block .list-product-checkout");
    if (!listProductCheckout) return;

    // If Buy Now parameters present, fetch product and render directly
    if (buyNowId) {
        if (!userId) {
            alert("Please login to use Buy Now.");
            window.location.href = "login.html";
            return;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/get_products.php`);
            const data = await response.json();
            if (data.success && Array.isArray(data.products)) {
                const product = data.products.find(p => String(p.id) === String(buyNowId));
                if (product) {
                    const quantity = 1; // Buy Now quantity is 1 unit of the selected weight
                    const price = buyNowPrice ? parseFloat(buyNowPrice) : (product.price || 0);
                    // Pass buyNowWeight as the size/weight detail
                    renderBuyNowCheckout(product, quantity, price, buyNowWeight);
                    return;
                }
            }
        } catch (error) {
            console.error("Error fetching product for Buy Now:", error);
        }
    }

    // Normal flow: require login and fetch cart
    if (!userId) {
        alert("Please login to access checkout.");
        window.location.href = "login.html";
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/get_cart.php?user_id=${userId}`);
        const data = await response.json();
        if (data.success && data.cart && data.cart.length > 0) {
            renderCheckoutItems(data.cart);
        } else {
            renderEmptyCartState(listProductCheckout);
        }
    } catch (error) {
        console.error("Error fetching checkout details:", error);
        renderEmptyCartState(listProductCheckout);
    }
}

function renderCheckoutItems(cartItems) {
    const listProductCheckout = document.querySelector(".checkout-block .list-product-checkout");
    if (!listProductCheckout) return;

    listProductCheckout.innerHTML = "";
    let totalCart = 0;

    cartItems.forEach((product) => {
        const price = parseFloat(product.price) || 0;
        const qty = parseInt(product.quantity || 1);
        const lineTotal = price * qty;
        totalCart += lineTotal;

        const image = product.image || "assets/images/no-image.jpg";
        const name = product.name || "Product";
        const size = product.size || "M";
        const color = product.color || "Default";

        const itemHtml = `
            <div class="item flex items-center justify-between w-full pb-5 border-b border-line gap-6 mt-5">
                <div class="bg-img w-[100px] aspect-square flex-shrink-0 rounded-lg overflow-hidden">
                    <img src="${image}" alt="${name}" class="w-full h-full object-cover" />
                </div>
                <div class="flex items-center justify-between w-full">
                    <div>
                        <div class="name text-title font-semibold">${name}</div>
                        <div class="caption1 text-secondary mt-2">
                            <span class='size capitalize'>${size}</span>
                            <span>/</span>
                            <span class='color capitalize'>${color}</span>
                        </div>
                        <div class="remove-btn text-red cursor-pointer mt-2 text-sm underline hover:no-underline" onclick="deleteFromCheckout(${product.cart_id})">
                            Remove
                        </div>
                    </div>
                    <div class="text-title text-right">
                        <span>${qty} x ₹${price.toFixed(2)}</span>
                        <div class="mt-1 font-bold">₹${lineTotal.toFixed(2)}</div>
                    </div>
                </div>
            </div>
        `;
        listProductCheckout.insertAdjacentHTML("beforeend", itemHtml);
    });

    const totalEl = document.querySelector(".total-cart-block .total-cart");
    if (totalEl) totalEl.innerHTML = `₹${totalCart.toFixed(2)}`;

    const checkoutTotalEl = document.getElementById("checkout-total");
    if (checkoutTotalEl) checkoutTotalEl.textContent = `₹${totalCart.toFixed(2)}`;

    localStorage.setItem("cart_total", totalCart.toFixed(2));
}

function renderEmptyCartState(container) {
    container.innerHTML = `
        <div class="text-center py-10">
            <p class="text-secondary font-semibold mb-4">Your cart is empty. Please add products before checkout.</p>
            <a href="shop.html" class="button-main inline-block px-6 py-2 bg-black text-white rounded-lg">Go to Shop</a>
        </div>
    `;

    // Reset totals to 0
    const totalEl = document.querySelector(".total-cart-block .total-cart");
    if (totalEl) totalEl.innerHTML = `₹0.00`;

    const checkoutTotalEl = document.getElementById("checkout-total");
    if (checkoutTotalEl) checkoutTotalEl.textContent = `₹0.00`;

    localStorage.setItem("cart_total", "0.00");

    // Hide or disable the checkout Proceed button if cart is empty
    const proceedBtn = document.querySelector(".checkout-block .block-button button");
    if (proceedBtn) {
        proceedBtn.disabled = true;
        proceedBtn.style.opacity = "0.5";
        proceedBtn.style.cursor = "not-allowed";
    }
}

// Render a single product for the Buy Now flow
function renderBuyNowCheckout(product, quantity, price, sizeParam) {
    const listProductCheckout = document.querySelector(".checkout-block .list-product-checkout");
    if (!listProductCheckout) return;
    // Clear any existing items
    listProductCheckout.innerHTML = "";
    const lineTotal = price * quantity;
    const image = product.image || (product.images && product.images[0]) || "./assets/images/no-image.jpg";
    const name = product.name || "Product";
    const size = sizeParam || product.size || "N/A";
    const color = product.color || "N/A";
    const itemHtml = `
        <div class="item flex items-center justify-between w-full pb-5 border-b border-line gap-6 mt-5">
            <div class="bg-img w-[100px] aspect-square flex-shrink-0 rounded-lg overflow-hidden">
                <img src="${image}" alt="${name}" class="w-full h-full object-cover" />
            </div>
            <div class="flex items-center justify-between w-full">
                <div>
                    <div class="name text-title font-semibold">${name}</div>
                    <div class="caption1 text-secondary mt-2">
                        <span class='size capitalize'>${size}</span><span>/</span><span class='color capitalize'>${color}</span>
                    </div>
                </div>
                <div class="text-title text-right">
                    <span>${quantity} x ₹${price.toFixed(2)}</span>
                    <div class="mt-1 font-bold">₹${lineTotal.toFixed(2)}</div>
                </div>
            </div>
        </div>
    `;
    listProductCheckout.insertAdjacentHTML("beforeend", itemHtml);
    // Update totals
    const totalEl = document.querySelector(".total-cart-block .total-cart");
    if (totalEl) totalEl.innerHTML = `₹${lineTotal.toFixed(2)}`;
    const checkoutTotalEl = document.getElementById("checkout-total");
    if (checkoutTotalEl) checkoutTotalEl.textContent = `₹${lineTotal.toFixed(2)}`;
    localStorage.setItem("cart_total", lineTotal.toFixed(2));
}

async function deleteFromCheckout(cartId) {
    if (!confirm("Remove this item from cart?")) return;

    const userId = localStorage.getItem("user_id");
    if (!userId) return;

    try {
        const response = await fetch(`${API_BASE_URL}/delete_cart.php`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: cartId, user_id: userId })
        });
        const data = await response.json();
        if (data.success) {
            verifyUserAndFetchCart(); // Re-fetch and re-render
            // Update header cart counter if functions are globally accessible
            if (typeof fetchMiniCart === "function") fetchMiniCart(userId);
            if (typeof updateHeaderCart === "function") updateHeaderCart();
        } else {
            alert(data.message || "Failed to remove item");
        }
    } catch (error) {
        console.error("Error deleting cart item:", error);
    }
}

let isPlacingOrder = false;

async function placeOrder() {
    if (event) {
        event.preventDefault(); // Prevent page refresh if inside a form
    }

    if (isPlacingOrder) return;

    const userId = localStorage.getItem("user_id");
    if (!userId) {
        alert("Please login to access checkout.");
        window.location.href = "login.html";
        return;
    }

    // Read checkout form fields
    const firstName = document.getElementById("firstName")?.value?.trim() || "";
    const lastName = document.getElementById("lastName")?.value?.trim() || "";
    const email = document.getElementById("email")?.value?.trim() || "";
    const phoneNumber = document.getElementById("phoneNumber")?.value?.trim() || "";
    const region = document.getElementById("region")?.value || "default";
    const city = document.getElementById("city")?.value?.trim() || "";
    const apartment = document.getElementById("apartment")?.value?.trim() || "";
    const country = document.getElementById("country")?.value?.trim() || "";
    const postal = document.getElementById("postal")?.value?.trim() || "";
    const note = document.getElementById("note")?.value?.trim() || "";

    // Validate required fields
    if (!firstName) {
        alert("First Name is required.");
        return;
    }
    if (!email) {
        alert("Email Address is required.");
        return;
    }
    if (!phoneNumber) {
        alert("Phone Number is required.");
        return;
    }
    if (!city) {
        alert("Town/City is required.");
        return;
    }
    if (!country) {
        alert("State is required.");
        return;
    }
    if (!postal) {
        alert("Postal Code is required.");
        return;
    }

    // Disable Proceed button and show "Processing..."
    const proceedBtn = document.querySelector(".checkout-block .block-button button");
    const originalBtnText = proceedBtn ? proceedBtn.innerHTML : "Proceed";
    if (proceedBtn) {
        proceedBtn.disabled = true;
        proceedBtn.innerHTML = "Processing...";
        proceedBtn.style.opacity = "0.7";
    }

    isPlacingOrder = true;

    try {
        const urlParams = new URLSearchParams(window.location.search);
        const buyNowId = urlParams.get('id');
        const buyNowPrice = urlParams.get('price');
        const buyNowWeight = urlParams.get('weight');

        const payload = {
            user_id: userId,
            firstName: firstName,
            lastName: lastName,
            email: email,
            phoneNumber: phoneNumber,
            region: region === "default" ? "" : region,
            city: city,
            apartment: apartment,
            country: country,
            postal: postal,
            note: note
        };

        if (buyNowId) {
            payload.buy_now_product_id = buyNowId;
            payload.buy_now_price = buyNowPrice;
            payload.buy_now_weight = buyNowWeight;
        }

        const response = await fetch(`${API_BASE_URL}/create_phonepe_order.php`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (data.success === true && data.payment_url) {
            // Store order details in localStorage
            localStorage.setItem("latest_order_id", data.order_id);
            localStorage.setItem("latest_merchant_order_id", data.merchant_order_id);
            localStorage.setItem("latest_phonepe_order_id", data.phonepe_order_id);

            // Redirect to PhonePe payment page
            window.location.href = data.payment_url;
        } else {
            alert(data.message || "Payment initiation failed. Please try again.");
            // Re-enable Proceed button
            if (proceedBtn) {
                proceedBtn.disabled = false;
                proceedBtn.innerHTML = originalBtnText;
                proceedBtn.style.opacity = "1";
            }
            isPlacingOrder = false;
        }
    } catch (error) {
        console.error("Error creating PhonePe order:", error);
        alert("An error occurred during payment initiation. Please try again.");
        // Re-enable Proceed button
        if (proceedBtn) {
            proceedBtn.disabled = false;
            proceedBtn.innerHTML = originalBtnText;
            proceedBtn.style.opacity = "1";
        }
        isPlacingOrder = false;
    }
}
