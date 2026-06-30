// Shop Mega Menu - Dynamic Categories and Products
const SHOP_MEGA_API_BASE = "https://indiantribe.brandmindz.com/routes/auth/shop";

// Store categories and products for mega menu
let megaMenuCategories = [];
let megaMenuProducts = [];

// Load and populate Shop mega menu
async function loadShopMegaMenu() {
    try {
        // Fetch categories
        const categoriesResponse = await fetch(`${SHOP_MEGA_API_BASE}/get_categories.php`);
        const categoriesData = await categoriesResponse.json();
        
        if (categoriesData.success && Array.isArray(categoriesData.categories)) {
            megaMenuCategories = categoriesData.categories;
        }
        
        // Fetch products
        const productsResponse = await fetch(`${SHOP_MEGA_API_BASE}/get_products.php`);
        const productsData = await productsResponse.json();
        
        if (productsData.success && Array.isArray(productsData.products)) {
            megaMenuProducts = productsData.products;
        }
        
        // Render the mega menu
        renderShopMegaMenu();
        
    } catch (error) {
        console.error("Error loading Shop mega menu:", error);
    }
}

// Render Shop mega menu with categories and products
function renderShopMegaMenu() {
    const desktopContainer = document.querySelector('.mega-menu .nav-link');
    const mobileContainer = document.querySelector('#menu-mobile .sub-nav-mobile .nav-link');
    
    const containers = [
        { el: desktopContainer, isMobile: false },
        { el: mobileContainer, isMobile: true }
    ];

    containers.forEach(({ el, isMobile }) => {
        if (!el) return;

        // Clear existing content
        el.innerHTML = '';

        // Render each category with its products
        megaMenuCategories.forEach(category => {
            // Filter products for this category
            const categoryProducts = megaMenuProducts.filter(
                product => String(product.category_id) === String(category.id)
            );

            // Only show categories that have products
            if (categoryProducts.length === 0) return;

            // Create category column
            const categoryColumn = document.createElement('div');
            categoryColumn.className = 'nav-item';

            // Category header
            const categoryHeader = document.createElement('div');
            categoryHeader.className = 'text-button-uppercase pb-1'; // Reduced padding for mobile/desktop parity
            categoryHeader.textContent = category.name || category.category_name || 'Category';

            // Products list
            const productsList = document.createElement('ul');

            // Add products (limit to 8 products per category for better UX)
            categoryProducts.slice(0, 8).forEach(product => {
                const productItem = document.createElement('li');

                const productLink = document.createElement('a');
                productLink.href = `updated_shop.html?id=${product.id}`;
                productLink.className = 'link text-secondary duration-300 hover:text-black';
                productLink.textContent = product.name || 'Product';

                productItem.appendChild(productLink);
                productsList.appendChild(productItem);
            });

            // If there are more products, add "View All" link
            if (categoryProducts.length > 8) {
                const viewAllItem = document.createElement('li');
                viewAllItem.className = 'mt-2';

                const viewAllLink = document.createElement('a');
                viewAllLink.href = `shop.html?category=${category.id}`;
                viewAllLink.className = 'link text-black font-semibold duration-300 hover:underline';
                viewAllLink.textContent = `View All (${categoryProducts.length})`;

                viewAllItem.appendChild(viewAllLink);
                productsList.appendChild(viewAllItem);
            }

            categoryColumn.appendChild(categoryHeader);
            categoryColumn.appendChild(productsList);
            el.appendChild(categoryColumn);
        });

        // If no categories were rendered, show a message
        if (el.children.length === 0) {
            el.innerHTML = `
                <div class="text-center py-4 text-secondary col-span-2">
                    No categories available
                </div>
            `;
        }
    });
}

// Initialize on load
document.addEventListener('DOMContentLoaded', loadShopMegaMenu);
