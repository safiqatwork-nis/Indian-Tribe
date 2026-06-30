document.addEventListener("DOMContentLoaded", function () {
    // Function to fetch cart data from the correct API endpoint
    function fetchCartData() {
        fetch('https://indiantribe.brandmindz.com/routes/auth/shop/get_cart.php', {
            method: 'GET', // Use GET or POST based on your API method
            headers: {
                'Content-Type': 'application/json',
            }
        })
        .then(response => response.json())
        .then(data => {
            console.log("API Response:", data); // Debugging output
            if (data.success) {
                // If API returns success, populate cart items
                const cartItems = data.cart_items; // Assuming the API returns cart items in 'cart_items'
                updateCart(cartItems);
            } else {
                // Handle error response
                console.log("Error fetching cart data", data.message);
            }
        })
        .catch(error => {
            console.error("Error:", error);
        });
    }

    // Function to update the cart with dynamic data
    function updateCart(cartItems) {
        const productList = document.querySelector('.list-product-main');

        // Clear the existing static product rows (if any)
        productList.innerHTML = '';

        // Iterate through cart items and create product rows
        cartItems.forEach(item => {
            const productRow = document.createElement('div');
            productRow.classList.add('bg-white', 'border', 'border-line', 'rounded-lg', 'mb-3');

            // Create the content for each product row
            productRow.innerHTML = `
                <div class="flex items-center py-4 px-4">
                    <div class="w-1/2">
                        <div class="text-title">${item.product_name}</div>
                    </div>
                    <div class="w-1/12">
                        <div class="text-title">$${item.price}</div>
                    </div>
                    <div class="w-1/6">
                        <div class="text-title">${item.quantity}</div>
                    </div>
                    <div class="w-1/6">
                        <div class="text-title">$${(item.price * item.quantity).toFixed(2)}</div>
                    </div>
                </div>
            `;

            // Append the product row to the product list
            productList.appendChild(productRow);
        });

        // Update the total price dynamically
        updateCartTotal(cartItems);
    }

    // Function to update the order summary and total price
    function updateCartTotal(cartItems) {
        const totalProductElement = document.querySelector('.total-product');
        const totalCartElement = document.querySelector('.total-cart');

        let subtotal = 0;

        // Calculate subtotal
        cartItems.forEach(item => {
            subtotal += item.price * item.quantity;
        });

        // Update the subtotal in the DOM
        totalProductElement.textContent = subtotal.toFixed(2);

        // Update the total cart amount (including shipping, etc.)
        const shippingPrice = parseFloat(document.querySelector('.ship').textContent.replace('$', '')) || 0;
        const discount = parseFloat(document.querySelector('.discount').textContent.replace('$', '')) || 0;

        const total = subtotal + shippingPrice - discount;

        totalCartElement.textContent = total.toFixed(2);
    }

    // Fetch the cart data when the page loads
    fetchCartData();
});
