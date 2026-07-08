// Product Detail Page - Dynamic Product Loading
const PRODUCT_API_BASE = "https://indiantribe.brandmindz.com/routes/auth/shop";

// Store current product's category ID
let currentProductCategoryId = null;

// Load product details on page load
document.addEventListener('DOMContentLoaded', () => {
    loadProductDetails();
});

// Sync UI when state is ready or updated
window.addEventListener('state:ready', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    if (productId && window.updateProductUI) {
        window.updateProductUI(productId);
    }
    if (window.syncAllUI) {
        window.syncAllUI(); // Sync related products and best sellers
    }
});

async function loadProductDetails() {
    // Get product ID from URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
        console.warn("No product ID found in URL");
        // Keep static content if no ID provided
        return;
    }

    try {
        // We always fetch get_products.php to have the full list for best sellers
        const response = await fetch(`${PRODUCT_API_BASE}/get_products.php?limit=100`);
        const data = await response.json();

        if (!data.success || !Array.isArray(data.products)) {
            console.error("Failed to fetch products from API");
            return;
        }

        const allProducts = data.products;

        // Cache all products
        if (!window.dynamicProductCache) {
            window.dynamicProductCache = {};
        }
        allProducts.forEach(p => {
            window.dynamicProductCache[String(p.id)] = p;
        });

        // Find the specific product
        let product = allProducts.find(p => String(p.id) === String(productId));

        if (!product) {
            console.log("Product not found in batch list, fetching specific product ID:", productId);
            const singleResponse = await fetch(`${PRODUCT_API_BASE}/get_product.php?product_id=${productId}`);
            const singleData = await singleResponse.json();
            if (singleData.success && singleData.product) {
                product = singleData.product;
                // Normalize property name differences between get_product.php and get_products.php if any
                if (product.images_full && !product.images) {
                    product.images = product.images_full;
                }
                window.dynamicProductCache[String(product.id)] = product;
            }
        }

        if (!product) {
            console.error("Product not found for ID:", productId);
            return;
        }

        // Store category ID for related products
        currentProductCategoryId = product.category_id;

        // Populate the product detail page
        populateProductDetail(product);

        // Render Dynamic Ratings & Reviews (Centralized)
        renderRatingsUI(product);
        renderCustomerReviews(productId);

        // Load related products from same category (stays unchanged)
        // Load related products from same category
        loadRelatedProducts(productId, product.category_id, product);

        // Render Best Sellers for "You'll Love this Too" section
        const bestSellers = allProducts.filter(p => String(p.is_best_seller) === "1");
        renderBestSellerProducts(bestSellers);

    } catch (error) {
        console.error("Error loading product details:", error);
    }
}

function populateProductDetail(product) {
    try {
        console.log("Populating product details for:", product.name);

        // 1. Title
        document.title = `${product.name} - Indian Tribe`;
        const titleEl = document.getElementById('productTitle');
        const productNameClass = document.querySelector('.product-name.heading4');
        const mainContainer = document.querySelector('.product-container');

        if (titleEl) titleEl.textContent = product.name;
        if (productNameClass) productNameClass.textContent = product.name;
        if (mainContainer) mainContainer.dataset.productId = product.id;

        // 2. Ratings & Reviews - Handled by renderRatingsUI(product) now

        // Delivery Date (Next 7 days)
        const deliveryDateEl = document.getElementById('deliveryDate');
        if (deliveryDateEl) {
            const date = new Date();
            date.setDate(date.getDate() + 7);
            const options = { weekday: 'long', day: 'numeric', month: 'short' };
            // Format example: "Monday, 12 Feb"
            // toLocaleString might give "Monday, 12 Feb", let's customize if needed or use standard
            const formattedDate = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', weekday: 'long' });
            deliveryDateEl.textContent = formattedDate;
        }


        // 3. Images
        const images = Array.isArray(product.images)
            ? product.images.filter(img => img && img !== "__EMPTY__").map(img => {
                if (img.startsWith("http") || img.startsWith("./") || img.startsWith("/")) return img;
                return `https://indiantribe.brandmindz.com/routes/uploads/products/${img}`;
            })
            : ["./assets/images/product/1000x1000.png"];

        if (images.length === 0) images.push("./assets/images/product/1000x1000.png");

        // Main Image
        const mainImage = document.getElementById('mainImage');
        if (mainImage) mainImage.src = images[0];

        // Thumbnails (updated_shop.html style)
        const thumbListEl = document.getElementById('thumbnailList');
        if (thumbListEl) {
            thumbListEl.innerHTML = '';
            images.slice(0, 4).forEach((imgSrc, index) => {
                const thumb = document.createElement('div');
                thumb.className = `thumbnail ${index === 0 ? 'active' : ''}`;
                thumb.innerHTML = `<img src="${imgSrc}" alt="thumb" onerror="this.src='./assets/images/product/1000x1000.png'">`;
                thumb.addEventListener('click', () => {
                    if (mainImage) mainImage.src = imgSrc;
                    document.querySelectorAll('.thumbnail').forEach(t => t.classList.remove('active'));
                    thumb.classList.add('active');
                });
                thumbListEl.appendChild(thumb);
            });
        }

        // Thumbnails (legacy/other pages style)
        const thumbContainerLegacy = document.querySelector('.list-img .flex.gap-4');
        if (thumbContainerLegacy) {
            thumbContainerLegacy.innerHTML = '';
            images.slice(0, 4).forEach((imgSrc, index) => {
                const thumb = document.createElement('img');
                thumb.src = imgSrc;
                thumb.className = `thumb w-20 h-20 rounded-xl object-cover border cursor-pointer ${index === 0 ? 'ring-2 ring-black' : ''}`;
                thumb.addEventListener('click', () => {
                    if (mainImage) mainImage.src = imgSrc;
                });
                thumbContainerLegacy.appendChild(thumb);
            });
        }


        // 4. Price & Discount Logic
        const updatePriceDisplay = (price, originalPrice) => {
            // Updated Shop HTML Elements
            const currentPriceEl = document.getElementById('currentPrice');
            const originalPriceEl = document.getElementById('originalPrice');
            const discountEl = document.getElementById('discountPercentage');
            const specialPriceLabel = document.querySelector('.special-price-label');

            if (currentPriceEl) currentPriceEl.textContent = `₹${Number(price).toLocaleString('en-IN')}`;

            if (originalPriceEl) {
                if (originalPrice && originalPrice > price) {
                    originalPriceEl.textContent = `₹${Number(originalPrice).toLocaleString('en-IN')}`;
                    originalPriceEl.style.display = 'inline';
                } else {
                    originalPriceEl.style.display = 'none';
                }
            }

            if (discountEl) {
                if (originalPrice && originalPrice > price) {
                    const disc = Math.round(((originalPrice - price) / originalPrice) * 100);
                    discountEl.textContent = `${disc}% off`;
                    discountEl.style.display = 'inline';
                } else {
                    discountEl.style.display = 'none';
                }
            }

            // Extra Off Label
            if (specialPriceLabel) {
                const extraOff = (originalPrice && originalPrice > price) ? (originalPrice - price) : 0;
                if (extraOff > 0) {
                    specialPriceLabel.textContent = `Extra ₹${extraOff} off`;
                    specialPriceLabel.style.display = 'block';
                } else {
                    specialPriceLabel.style.display = 'none';
                }
            }

            // Legacy Price Elements
            const productSale = document.querySelector('.product-sale');
            if (productSale) {
                // ... same logic if needed
            }
            const productPriceH5 = document.querySelector('.product-price.heading5');
            if (productPriceH5) productPriceH5.textContent = `₹${Number(price).toLocaleString('en-IN')}`;
        };


        // 5. Variations
        const variation = (Array.isArray(product.variations) && product.variations[0]) || {};
        const initialPrice = variation.amount || product.price || 0;
        const initialOriginalPrice = variation.strike_amount || product.oldPrice || 0;

        // Initialize Price
        updatePriceDisplay(initialPrice, initialOriginalPrice);

        // Render Quantity/Weights
        const quantityOptionsEl = document.getElementById('quantityOptions');
        const selectedQuantityText = document.getElementById('selectedQuantityText');

        if (quantityOptionsEl && Array.isArray(product.variations) && product.variations.length > 0) {
            quantityOptionsEl.innerHTML = '';
            product.variations.forEach((v, index) => {
                const group = document.createElement('div');
                group.className = 'quantity-option-group';

                const box = document.createElement('div');
                box.className = `quantity-box ${index === 0 ? 'selected' : ''}`;
                box.textContent = v.quantity;
                if (index === 0 && selectedQuantityText) selectedQuantityText.textContent = v.quantity;

                box.addEventListener('click', () => {
                    document.querySelectorAll('.quantity-box').forEach(b => b.classList.remove('selected'));
                    box.classList.add('selected');
                    if (selectedQuantityText) selectedQuantityText.textContent = v.quantity;
                    updatePriceDisplay(v.amount, v.strike_amount);
                });

                group.appendChild(box);
                quantityOptionsEl.appendChild(group);
            });
        } else {
            const qs = document.getElementById('quantitySection');
            if (qs) qs.style.display = 'none';
        }

        // 6. Description & Benefits
        const benefitsListEl = document.getElementById('benefitsList');
        if (benefitsListEl) {
            const benefits = product.benefits || "";
            if (benefits) {
                benefitsListEl.innerHTML = benefits.split('\n').map(b => `<li>${b.trim()}</li>`).join('');
            } else {
                benefitsListEl.innerHTML = '<li>Details available on request</li>';
            }
        }

        const descEl = document.getElementById('productDescription');
        if (descEl) descEl.innerHTML = product.product_description || product.description || 'No description available.';

        // 7. Highlights
        const highlightsEl = document.getElementById('productHighlights');
        if (highlightsEl) {
            highlightsEl.innerHTML = '';
            const hData = [
                { key: 'Brand', val: product.brand || 'Indian Tribe' },
                { key: 'Category', val: product.category_name || product.category || 'N/A' },
                { key: 'Status', val: product.stock_status || 'In Stock' }
            ];
            hData.forEach(h => {
                highlightsEl.innerHTML += `
                    <div class="highlight-item">
                        <div class="highlight-key">${h.key}</div>
                        <div class="highlight-val">${h.val}</div>
                    </div>
                `;
            });
        }

        // 8. Action Buttons & Wishlist Sync
        const cartBtn = document.querySelector('.btn-cart');
        const buyBtn = document.querySelector('.btn-buy');
        const mainWishlistBtn = document.querySelector('.wishlist-icon'); // The one on the main image

        if (cartBtn) {
            cartBtn.dataset.productId = product.id;
            // Re-bind to ensure fresh logic
            const newCartBtn = cartBtn.cloneNode(true);
            cartBtn.parentNode.replaceChild(newCartBtn, cartBtn);

            newCartBtn.addEventListener('click', () => {
                if (window.addProductToCart) {
                    window.addProductToCart(product.id, newCartBtn);
                }
            });
        }

        if (buyBtn) {
            const newBuyBtn = buyBtn.cloneNode(true);
            buyBtn.parentNode.replaceChild(newBuyBtn, buyBtn);
            newBuyBtn.addEventListener('click', () => {
    const weight = document.getElementById('selectedQuantityText')?.textContent || "";
    const priceText = document.getElementById('currentPrice')?.textContent || "";
    const cleanPrice = priceText.replace(/[₹,\s]/g, '').trim();
    // Build checkout URL with product id, weight, and price
    const checkoutUrl = `checkout.html?id=${product.id}&weight=${encodeURIComponent(weight)}&price=${encodeURIComponent(cleanPrice)}`;
    // Redirect directly to checkout page
    window.location.href = checkoutUrl;
});
        }

        if (mainWishlistBtn) {
            mainWishlistBtn.dataset.productId = product.id;
            mainWishlistBtn.classList.add('add-wishlist-btn'); // For ui-sync.js to find and update

            const newWishBtn = mainWishlistBtn.cloneNode(true);
            newWishBtn.classList.add('add-wishlist-btn'); // Re-ensure it survives cloning if needed
            mainWishlistBtn.parentNode.replaceChild(newWishBtn, mainWishlistBtn);

            newWishBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (window.toggleWishlist) {
                    window.toggleWishlist(product.id, newWishBtn);
                }
            });
        }

        // 9. Hide Skeletons & Sync UI state
        hideSkeletons();

        if (window.IndianTribeState && window.updateProductUI) {
            window.updateProductUI(product.id);
        }

    } catch (error) {
        console.error("Error populating product details:", error);
    }
}

function hideSkeletons() {
    // Remove skeleton class and loading-hidden from all elements
    // This allows the "Design-First" structure to show through even before data is fully injected
    document.querySelectorAll('.skeleton').forEach(el => {
        el.classList.remove('skeleton');
        // Do NOT set display: none, as it hides the design structure
    });

    document.querySelectorAll('.loading-hidden').forEach(el => {
        el.classList.remove('loading-hidden');
    });

    // Custom logic for main image
    const mainImg = document.getElementById('mainImage');
    const mainImgSkeleton = document.getElementById('mainImageSkeleton');
    if (mainImg && mainImgSkeleton) {
        mainImgSkeleton.style.display = 'none';
        mainImg.style.display = 'block';
    }
}

// Load related products from the same category
async function loadRelatedProducts(currentProductId, categoryId, mainProduct) {
    try {
        console.log(`Loading related products for Category ID: ${categoryId}`);
        const response = await fetch(`${PRODUCT_API_BASE}/get_product_by_category.php?category_id=${categoryId}`);
        const data = await response.json();

        if (!data.success || !Array.isArray(data.products)) {
            return;
        }

        const relatedProducts = data.products.filter(p => String(p.id) !== String(currentProductId));

        if (relatedProducts.length === 0) return;

        renderRelatedProducts(relatedProducts);

        if (mainProduct) {
            renderBuyTogetherRelatedProducts(relatedProducts, mainProduct);
        } else {
            console.warn("Main product object not available for Buy Together");
        }

    } catch (error) {
        console.error("Error loading related products:", error);
    }
}

// Helper function to generate product item HTML
// ... (Keep existing helpers or move them down)

// Helper function to generate product item HTML
function getProductItemHTML(product) {
    const variation = (Array.isArray(product.variations) && product.variations[0]) || {};
    const price = variation.amount || product.price || 0;
    const originPrice = variation.strike_amount || product.oldPrice || 0;

    let productImage = (Array.isArray(product.images) && product.images.length > 0)
        ? product.images[0]
        : './assets/images/product/1000x1000.png';

    if (productImage && !productImage.startsWith('http') && !productImage.startsWith('./') && !productImage.startsWith('/')) {
        productImage = `https://indiantribe.brandmindz.com/routes/uploads/products/${productImage}`;
    }

    // Flags
    const isNew = String(product.is_new_arrival) === "1" || product.new === true;
    const isSale = originPrice > price;

    return `
        <div class="product-item grid-type" data-item="${product.id}">
            <div class="product-main cursor-pointer block">
                <div class="product-thumb bg-white relative overflow-hidden rounded-2xl shadow-sm hover:shadow-md transition-all duration-500">
                    ${isNew ? `<div class="product-tag text-button-uppercase bg-green px-3 py-0.5 inline-block rounded-full absolute top-3 left-3 z-[1]">New</div>` : ''}
                    ${isSale ? `<div class="product-tag text-button-uppercase bg-red text-white px-3 py-0.5 inline-block rounded-full absolute top-3 left-3 z-[1]">Sale</div>` : ''}
                    
                    <div class="list-action-right absolute top-3 right-3 max-lg:hidden flex flex-col gap-2 z-20">
                        <div class="add-wishlist-btn-dynamic w-[32px] h-[32px] flex items-center justify-center rounded-full bg-white duration-300 relative shadow-sm hover:bg-black hover:text-white cursor-pointer" data-product-id="${product.id}">
                            <i class="ph ph-heart text-lg"></i>
                        </div>
                        <div class="add-cart-btn-dynamic w-[32px] h-[32px] flex items-center justify-center rounded-full bg-white duration-300 relative shadow-sm hover:bg-black hover:text-white cursor-pointer" data-product-id="${product.id}">
                            <i class="ph ph-shopping-cart text-lg"></i>
                        </div>
                    </div>

                    <div class="product-img w-full h-full aspect-[3/4]">
                        <a href="updated_shop.html?id=${product.id}" class="block w-full h-full">
                            <img class="w-full h-full object-cover duration-700 hover:scale-110"
                                src="${productImage}" alt="${product.name}" 
                                onerror="this.src='./assets/images/product/1000x1000.png'"/>
                        </a>
                    </div>
                    
                    <!-- Mobile Quick Action -->
                    <div class="lg:hidden absolute bottom-2 right-2 flex flex-col gap-2 z-20">
                        <div class="add-wishlist-btn-dynamic w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-md" data-product-id="${product.id}">
                            <i class="ph ph-heart text-lg"></i>
                        </div>
                        <div class="add-cart-btn-dynamic w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shadow-md" data-product-id="${product.id}">
                            <i class="ph ph-shopping-cart text-lg"></i>
                        </div>
                    </div>
                </div>

                <div class="product-infor mt-4">
                    <h3 class="product-name text-title duration-300 font-medium">
                        <a href="updated_shop.html?id=${product.id}">${product.name}</a>
                    </h3>
                    <div class="product-price-block flex items-center gap-2 mt-1">
                        <div class="product-price text-title font-bold">₹${Number(price).toLocaleString('en-IN')}</div>
                        ${isSale ? `<div class="product-origin-price caption1 text-secondary2"><del>₹${Number(originPrice).toLocaleString('en-IN')}</del></div>` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Render related products in the swiper
function renderRelatedProducts(products) {
    const swiperWrapper = document.querySelector('.swiper-list-product .swiper-wrapper');
    if (!swiperWrapper) {
        console.warn("Swiper wrapper (.swiper-list-product) not found for related products");
        return;
    }

    swiperWrapper.innerHTML = '';
    const productsToShow = products.slice(0, 8);

    productsToShow.forEach(product => {
        const slide = document.createElement('div');
        slide.className = 'swiper-slide';
        slide.innerHTML = getProductItemHTML(product);
        swiperWrapper.appendChild(slide);
    });

    const swiperEl = document.querySelector('.swiper-list-product');
    if (swiperEl && swiperEl.swiper) {
        swiperEl.swiper.update();
    } else if (typeof Swiper !== 'undefined') {
        new Swiper('.swiper-list-product', {
            slidesPerView: 4,
            spaceBetween: 30,
            navigation: {
                nextEl: '.swiper-button-next2',
                prevEl: '.swiper-button-prev2',
            },
            breakpoints: {
                320: { slidesPerView: 2, spaceBetween: 16 },
                768: { slidesPerView: 3, spaceBetween: 20 },
                1200: { slidesPerView: 4, spaceBetween: 30 },
            },
        });
    }

    console.log(`Loaded ${productsToShow.length} related products`);
    if (window.syncAllUI) window.syncAllUI();
}

// Render Related Products in "Buy Together" Style
// Render Related Products in a Manual Carousel
function renderBuyTogetherRelatedProducts(products, mainProduct) {
    const container = document.getElementById('relatedProductsContainer');
    const slider = document.getElementById('relatedCarouselList');
    const prevBtn = document.getElementById('relatedPrevBtn');
    const nextBtn = document.getElementById('relatedNextBtn');

    if (!container || !slider) return;

    // Filter out the current product from related products
    const filteredProducts = products.filter(p => String(p.id) !== String(mainProduct.id));

    if (filteredProducts.length === 0) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';
    slider.innerHTML = '';

    // Render Related Product Cards
    filteredProducts.forEach(product => {
        let img = './assets/images/product/1000x1000.png';
        if (product.images && product.images.length > 0 && product.images[0] !== "__EMPTY__") {
            img = product.images[0];
            if (!img.startsWith('http') && !img.startsWith('./') && !img.startsWith('/')) {
                img = `https://indiantribe.brandmindz.com/routes/uploads/products/${img}`;
            }
        }

        const variation = (Array.isArray(product.variations) && product.variations[0]) || {};
        const price = Number(variation.amount || product.price || 0);
        const originPrice = Number(variation.strike_amount || product.oldPrice || 0);
        const discount = originPrice > price ? Math.round(((originPrice - price) / originPrice) * 100) : 0;

        const cardHtml = `
            <div class="bt-card" data-product-id="${product.id}">
                <div style="width: 100%; height: 160px; margin-bottom: 10px; position: relative;">
                     <img src="${img}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: contain;">
                     
                     <div class="add-wishlist-btn-dynamic" data-product-id="${product.id}" 
                          style="position: absolute; top: 8px; right: 8px; width: 30px; height: 30px; background: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 5px rgba(0,0,0,0.1); cursor: pointer; z-index: 10;">
                        <i class="ph ph-heart" style="font-size: 18px;"></i>
                     </div>
                </div>
                <div style="width: 100%;">
                    <a href="updated_shop.html?id=${product.id}" style="font-size: 14px; color: #212121; text-decoration: none; display: block; margin-bottom: 4px; line-height: 1.4; height: 40px; overflow: hidden;">${product.name}</a>
                    
                    <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px;">
                         <div style="background: #388e3c; color: #fff; font-size: 11px; padding: 2px 5px; border-radius: 3px; font-weight: 600;">${product.average_rating || '4.5'} <i class="ph-fill ph-star" style="font-size: 10px;"></i></div>
                         <span style="font-size: 12px; color: #878787;">(${product.total_ratings || 120})</span>
                    </div>

                    <div style="font-size: 16px;">
                        <span style="font-weight: 600;">₹${price.toLocaleString('en-IN')}</span>
                        ${originPrice > price ? `<del style="color: #878787; font-size: 13px; margin-left: 6px;">₹${originPrice.toLocaleString('en-IN')}</del>` : ''}
                        ${discount > 0 ? `<span style="color: #388e3c; font-size: 13px; margin-left: 6px;">${discount}% off</span>` : ''}
                    </div>

                    <button class="add-cart-btn-dynamic" data-product-id="${product.id}" 
                            style="width: 100%; margin-top: 10px; padding: 8px; background: #000; color: #fff; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer; border: none; transition: all 0.3s ease;">
                        Add to Cart
                    </button>
                </div>
            </div>
        `;
        slider.insertAdjacentHTML('beforeend', cardHtml);
    });

    // Slider Logic (Manual)
    let currentIndex = 0;
    const cardWidth = 220; // card(200) + gap(20)
    const visibleCards = Math.floor(slider.parentElement.clientWidth / cardWidth) || 1;
    const maxIndex = Math.max(0, filteredProducts.length - visibleCards);

    const updateSlider = () => {
        slider.style.transform = `translateX(-${currentIndex * cardWidth}px)`;
        // Disable/Enable buttons
        if (prevBtn) prevBtn.style.display = currentIndex === 0 ? 'none' : 'flex';
        if (nextBtn) nextBtn.style.display = currentIndex >= maxIndex ? 'none' : 'flex';
    };

    if (prevBtn) {
        prevBtn.onclick = () => {
            if (currentIndex > 0) {
                currentIndex--;
                updateSlider();
            }
        };
    }

    if (nextBtn) {
        nextBtn.onclick = () => {
            if (currentIndex < maxIndex) {
                currentIndex++;
                updateSlider();
            }
        };
    }

    // Initial state
    updateSlider();
    if (window.syncAllUI) window.syncAllUI();

    // Handle window resize for responsiveness
    window.addEventListener('resize', () => {
        const newVisibleCards = Math.floor(slider.parentElement.clientWidth / cardWidth) || 1;
        const newMaxIndex = Math.max(0, filteredProducts.length - newVisibleCards);
        if (currentIndex > newMaxIndex) currentIndex = newMaxIndex;
        updateSlider();
    });
}

// Render Best Seller products in "You'll Love this Too" section
function renderBestSellerProducts(products) {
    const swiperWrapper = document.querySelector('.swiper-product-scroll .swiper-wrapper');
    if (!swiperWrapper) {
        console.warn("Swiper wrapper (.swiper-product-scroll) not found for best sellers");
        return;
    }

    swiperWrapper.innerHTML = '';
    const productsToShow = products.slice(0, 8);

    productsToShow.forEach(product => {
        const slide = document.createElement('div');
        slide.className = 'swiper-slide';
        slide.innerHTML = getProductItemHTML(product);
        swiperWrapper.appendChild(slide);
    });

    const swiperEl = document.querySelector('.swiper-product-scroll');
    if (swiperEl && swiperEl.swiper) {
        swiperEl.swiper.update();
    } else if (typeof Swiper !== 'undefined') {
        new Swiper(".swiper-product-scroll", {
            scrollbar: {
                el: ".swiper-scrollbar",
                hide: true,
            },
            loop: false,
            slidesPerView: 2,
            spaceBetween: 16,
            breakpoints: {
                640: { slidesPerView: 2, spaceBetween: 20 },
                1280: { slidesPerView: 3, spaceBetween: 20 },
            },
        });
    }

    console.log(`Loaded ${productsToShow.length} best seller products`);
    if (window.syncAllUI) window.syncAllUI();
}


// Render Dynamic Ratings & Reviews Distribution
// Helper to update ratings based on fetched reviews array
function updateRatingsFromReviews(reviews) {
    if (!reviews || !Array.isArray(reviews)) return;

    const totalRatings = reviews.length;
    const textReviews = reviews.filter(r => r.text || r.review_text).length;

    let sum = 0;
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    reviews.forEach(r => {
        const rating = Math.round(Number(r.rating) || 5);
        sum += rating;
        if (counts[rating] !== undefined) counts[rating]++;
    });

    const avg = totalRatings > 0 ? (sum / totalRatings).toFixed(1) : "0.0";

    renderRatingsUI({
        average_rating: avg,
        total_ratings: totalRatings,
        total_text_reviews: textReviews,
        reviews: reviews
    });
}

// Render Dynamic Ratings UI (Badge, Count, Distribution Bars)
function renderRatingsUI(product) {
    try {
        const reviews = product.reviews || [];
        const totalRatings = product.total_ratings || 0;
        const totalTextReviews = product.total_text_reviews || totalRatings; // fallback
        const avg = product.average_rating || "0.0";

        // Calculate Distribution if not provided directly
        const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach(r => {
            const star = Math.round(Number(r.rating) || 0);
            if (counts[star] !== undefined) counts[star]++;
        });

        // Update Header Elements
        const avgBadge = document.getElementById('avgRatingBadge');
        const ratingCountText = document.getElementById('ratingCountText');

        if (avgBadge) {
            avgBadge.textContent = `${avg} ★`;
            avgBadge.classList.remove('skeleton');
            avgBadge.style.width = 'auto'; // allow expansion
        }
        if (ratingCountText) {
            ratingCountText.textContent = `${Number(totalRatings).toLocaleString('en-IN')} Ratings & ${Number(totalTextReviews).toLocaleString('en-IN')} Reviews`;
            ratingCountText.classList.remove('skeleton');
            ratingCountText.parentElement.classList.remove('skeleton');
        }

        // Update Summary Section Elements
        const avgSummary = document.getElementById('avgRatingSummary');
        const totalSummaryText = document.getElementById('totalRatingsText');

        if (avgSummary) {
            avgSummary.innerHTML = `${avg}<span>★</span>`;
        }
        if (totalSummaryText) {
            totalSummaryText.innerHTML = `${Number(totalRatings).toLocaleString('en-IN')} Ratings &<br>${Number(totalTextReviews).toLocaleString('en-IN')} Reviews`;
        }

        // Update Bars
        for (let i = 5; i >= 1; i--) {
            const percent = totalRatings > 0 ? (counts[i] / totalRatings) * 100 : 0;
            const barRow = document.querySelector(`.bar-row:nth-child(${6 - i})`);
            const bar = barRow ? barRow.querySelector('.bar-fill') : null;
            const barCount = barRow ? barRow.querySelector('.count') : null;

            if (bar) {
                bar.classList.remove('skeleton');
                bar.style.width = `${percent}%`;
            }
            if (barCount) {
                barCount.classList.remove('skeleton');
                barCount.style.height = 'auto';
                barCount.textContent = counts[i].toLocaleString('en-IN');
            }
        }

    } catch (err) {
        console.error("Error rendering ratings UI:", err);
    }
}

// Render Review List
async function renderCustomerReviews(productId) {
    const listContainer = document.getElementById('reviewsContainer');
    const imagesRow = document.getElementById('reviewImagesRow');
    if (!listContainer) return;

    try {
        const response = await fetch(`${PRODUCT_API_BASE}/get_reviews.php?product_id=${productId}`);
        const data = await response.json();

        // 1. Handle Empty State
        if (!data.success || !data.reviews || data.reviews.length === 0) {
            if (imagesRow) imagesRow.style.display = 'none';
            listContainer.innerHTML = `
                <div style="padding: 40px 20px; text-align: center; background: #fafafa; border-radius: 8px; margin: 20px 0;">
                    <i class="ph ph-chats-circle" style="font-size: 48px; color: #ccc; margin-bottom: 15px; display: block;"></i>
                    <p style="color: #666; font-size: 16px; font-weight: 500; margin: 0;">No reviews yet for this product.</p>
                </div>
            `;
            return;
        }

        const reviews = data.reviews;
        const photoReviews = reviews.filter(r => r.photo).map(r => {
            const fileName = r.photo;
            // Unified path check: prioritize 'reviews' but allow 'order' as fallback
            return {
                url: `https://indiantribe.brandmindz.com/routes/uploads/reviews/${fileName}`,
                fallbackUrl: `https://indiantribe.brandmindz.com/routes/uploads/order/${fileName}`,
                text: r.text || r.review_text || 'No comment provided.'
            };
        });

        // Global track for gallery
        window.allPhotoReviews = photoReviews;

        // 2. Render Image Row
        if (imagesRow) {
            if (photoReviews.length > 0) {
                imagesRow.style.display = 'flex';
                imagesRow.innerHTML = '';
                imagesRow.classList.remove('grid-mode'); // Limit to single row with +N

                photoReviews.forEach((item, idx) => {
                    const thumb = document.createElement('div');
                    thumb.className = 'review-thumb';
                    thumb.innerHTML = `<img src="${item.url}" style="width:100%; height:100%; object-fit:cover; border-radius:inherit;" 
                                            onerror="if(!this.dataset.triedFallback){ this.dataset.triedFallback=true; this.src='${item.fallbackUrl}'; } else { this.parentElement.style.display='none'; }">`;
                    thumb.onclick = () => openReviewPhotoViewer(idx);
                    imagesRow.appendChild(thumb);
                });

                // --- ADD DRAG-TO-SCROLL (SWIPE) FOR DESKTOP ---
                let isDown = false;
                let startX;
                let scrollLeft;

                imagesRow.addEventListener('mousedown', (e) => {
                    isDown = true;
                    imagesRow.classList.add('active');
                    startX = e.pageX - imagesRow.offsetLeft;
                    scrollLeft = imagesRow.scrollLeft;
                });
                imagesRow.addEventListener('mouseleave', () => {
                    isDown = false;
                    imagesRow.classList.remove('active');
                });
                imagesRow.addEventListener('mouseup', () => {
                    isDown = false;
                    imagesRow.classList.remove('active');
                });
                imagesRow.addEventListener('mousemove', (e) => {
                    if (!isDown) return;
                    e.preventDefault();
                    const x = e.pageX - imagesRow.offsetLeft;
                    const walk = (x - startX) * 2; // scroll-fast
                    imagesRow.scrollLeft = scrollLeft - walk;
                });
            }
            else {
                imagesRow.style.display = 'none';
            }
        }

        // 2.5 Update Bars & Summary based on the reviews we just fetched
        updateRatingsFromReviews(reviews);

        // 3. Render Review List
        listContainer.innerHTML = '';
        reviews.forEach(review => {
            const reviewEl = document.createElement('div');
            reviewEl.className = 'review-item';

            const rating = Math.round(Number(review.rating) || 5);
            const timeAgo = review.created_at ? formatTimeAgo(review.created_at) : 'recently';

            const reviewerName = review.user_name || 'Anonymous User';
            const reviewText = review.text || review.review_text || 'No comment provided.';
            const reviewerLocation = review.location || "Verified Buyer";

            const photoUrl = review.photo ? `https://indiantribe.brandmindz.com/routes/uploads/reviews/${review.photo}` : null;
            const fallbackUrl = review.photo ? `https://indiantribe.brandmindz.com/routes/uploads/order/${review.photo}` : null;
            const photoHtml = photoUrl ? `
                <div class="review-image-wrapper" style="margin: 10px 0;">
                    <img src="${photoUrl}" class="review-img clickable-review-img" 
                         style="max-width: 150px; border-radius: 8px; cursor: pointer;"
                         onerror="if(!this.dataset.triedFallback){ this.dataset.triedFallback=true; this.src='${fallbackUrl}'; } else { this.parentElement.style.display='none'; }">
                </div>
            ` : '';

            reviewEl.innerHTML = `
                <div class="review-header">
                    <div class="review-star-badge">${rating} ★</div>
                    <div class="review-user-inline">${reviewerName}</div>
                    <span style="color: #388e3c; font-size: 12px; font-weight: 700; display: flex; align-items: center; gap: 4px;">
                      
                    </span>
                </div>
                <div class="review-body" style="margin-top: 10px;">
                    ${reviewText}
                </div>
               
                <div class="review-footer" style="margin-top: 10px;">
                    <span style="color:#878787; font-size:12px;">${reviewerLocation} • ${timeAgo}</span>
                </div>
            `;

            if (photoUrl) {
                const img = reviewEl.querySelector('.clickable-review-img');
                if (img) {
                    const photoIdx = photoReviews.findIndex(p => p.url === photoUrl);
                    img.onclick = () => openReviewPhotoViewer(photoIdx);
                }
            }

            listContainer.appendChild(reviewEl);
        });

    } catch (err) {
        console.error("Error rendering reviews:", err);
        listContainer.innerHTML = `<p style="color: red; text-align: center;">Failed to load reviews.</p>`;
    }
}

// Helper for time ago (simple version)
function formatTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} months ago`;
    return `${Math.floor(months / 12)} years ago`;
}

// Photo Viewer State
let currentViewerIndex = 0;

// Open Photo Viewer Modal
function openReviewPhotoViewer(index) {
    const modal = document.getElementById('reviewPhotoViewerModal');
    if (!modal || !window.allPhotoReviews || !window.allPhotoReviews[index]) return;

    currentViewerIndex = index;
    updatePhotoViewerUI();

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function updatePhotoViewerUI() {
    const item = window.allPhotoReviews[currentViewerIndex];
    if (!item) return;

    const viewerImg = document.getElementById('viewerImage');
    const viewerText = document.getElementById('viewerText');
    const counter = document.getElementById('viewerCounter');
    const prevBtn = document.getElementById('viewerPrev');
    const nextBtn = document.getElementById('viewerNext');

    if (viewerImg) {
        viewerImg.src = item.url;
        viewerImg.onerror = () => {
            if (!viewerImg.dataset.triedFallback) {
                viewerImg.dataset.triedFallback = true;
                viewerImg.src = item.fallbackUrl;
            } else {
                viewerImg.src = './assets/images/product/1000x1000.png'; // Placeholder fallback
                if (viewerText) viewerText.textContent = "Image not available on server. " + item.text;
            }
        };
        // Reset fallback flag on new image load
        viewerImg.dataset.triedFallback = "";
    }
    if (viewerText) viewerText.textContent = item.text;
    if (counter) counter.textContent = `${currentViewerIndex + 1} / ${window.allPhotoReviews.length}`;

    // Update Nav visibility/state
    if (prevBtn) {
        if (currentViewerIndex === 0) prevBtn.classList.add('disabled');
        else prevBtn.classList.remove('disabled');
    }
    if (nextBtn) {
        if (currentViewerIndex === window.allPhotoReviews.length - 1) nextBtn.classList.add('disabled');
        else nextBtn.classList.remove('disabled');
    }
}

function showNextPhoto() {
    if (currentViewerIndex < window.allPhotoReviews.length - 1) {
        currentViewerIndex++;
        updatePhotoViewerUI();
    }
}

function showPrevPhoto() {
    if (currentViewerIndex > 0) {
        currentViewerIndex--;
        updatePhotoViewerUI();
    }
}

// Setup Viewer Close Listeners
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('reviewPhotoViewerModal');
    if (!modal) return;

    const closeBtn = modal.querySelector('.close-viewer');
    const prevBtn = document.getElementById('viewerPrev');
    const nextBtn = document.getElementById('viewerNext');

    if (closeBtn) {
        closeBtn.onclick = () => {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        };
    }

    if (prevBtn) prevBtn.onclick = (e) => { e.stopPropagation(); showPrevPhoto(); };
    if (nextBtn) nextBtn.onclick = (e) => { e.stopPropagation(); showNextPhoto(); };

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('open')) return;
        if (e.key === 'ArrowRight') showNextPhoto();
        if (e.key === 'ArrowLeft') showPrevPhoto();
        if (e.key === 'Escape') {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        }
    });

    modal.onclick = (e) => {
        if (e.target === modal) {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        }
    };
});

// Review Modal Logic
document.addEventListener('DOMContentLoaded', () => {
    const rateBtn = document.getElementById('openReviewModalBtn');
    const modal = document.getElementById('reviewModal');
    if (!modal) return;

    const closeBtn = modal.querySelector('.close-review-modal');
    const stars = modal.querySelectorAll('#starInput i');
    const submitBtn = document.getElementById('submitReviewBtn');
    const photoInput = document.getElementById('reviewPhoto');
    const photoPreview = document.getElementById('photoPreview');
    const previewContainer = document.getElementById('photoPreviewContainer');
    const removePhoto = document.getElementById('removePhoto');

    let selectedRating = 0;

    if (rateBtn) {
        rateBtn.onclick = async () => {
            const userId = localStorage.getItem('user_id');
            const urlParams = new URLSearchParams(window.location.search);
            const productId = urlParams.get('id');

            if (!userId) {
                if (typeof showToast === 'function') showToast('Auth Required', 'Please login to rate this product', 'info');
                else alert('Please login to rate this product');
                setTimeout(() => window.location.href = 'login.html', 1500);
                return;
            }

            // UI Feedback: Disable button while checking
            const originalText = rateBtn.textContent;
            rateBtn.disabled = true;
            rateBtn.textContent = 'Verifying...';

            try {
                const response = await fetch(`${PRODUCT_API_BASE}/check_purchase.php?user_id=${userId}&product_id=${productId}`);
                const data = await response.json();

                if (data.success && data.is_purchased) {
                    modal.style.display = 'block';
                    document.body.style.overflow = 'hidden'; // Prevent scroll
                } else {
                    if (typeof showToast === 'function') {
                        showToast('Purchase Required', data.message || 'You can only review products you have purchased.', 'info');
                    } else {
                        alert(data.message || 'Purchase Required');
                    }
                }
            } catch (err) {
                console.error("Check purchase error:", err);
                if (typeof showToast === 'function') showToast('Error', 'Connection failed. Please try again.', 'error');
            } finally {
                rateBtn.disabled = false;
                rateBtn.textContent = originalText;
            }
        };
    }

    if (closeBtn) {
        closeBtn.onclick = () => {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        };
    }

    window.onclick = (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    };

    // Star Selection
    stars.forEach(star => {
        star.onmouseover = () => {
            const val = star.dataset.value;
            stars.forEach(s => s.classList.toggle('hover', s.dataset.value <= val));
        };
        star.onmouseout = () => {
            stars.forEach(s => s.classList.remove('hover'));
        };
        star.onclick = () => {
            selectedRating = star.dataset.value;
            stars.forEach(s => s.classList.toggle('active', s.dataset.value <= selectedRating));
        };
    });

    // Photo Preview
    if (photoInput) {
        photoInput.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (re) => {
                    photoPreview.src = re.target.result;
                    previewContainer.style.display = 'inline-block';
                };
                reader.readAsDataURL(file);
            }
        };
    }

    if (removePhoto) {
        removePhoto.onclick = () => {
            photoInput.value = '';
            previewContainer.style.display = 'none';
        };
    }

    // Submit Review
    if (submitBtn) {
        submitBtn.onclick = async () => {
            const userId = localStorage.getItem('user_id');
            const urlParams = new URLSearchParams(window.location.search);
            const productId = urlParams.get('id');
            const text = document.getElementById('reviewText').value;

            if (selectedRating === 0) {
                if (window.showToast) showToast('Warning', 'Please select a star rating', 'warning');
                return;
            }
            if (!text.trim()) {
                if (window.showToast) showToast('Warning', 'Please write a comment', 'warning');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';

            const formData = new FormData();
            formData.append('user_id', userId);
            formData.append('product_id', productId);
            formData.append('rating', selectedRating);
            formData.append('review_text', text);
            if (photoInput.files[0]) {
                formData.append('photo', photoInput.files[0]);
            }

            try {
                const response = await fetch(`${PRODUCT_API_BASE}/add_review.php`, {
                    method: 'POST',
                    body: formData
                });
                const resData = await response.json();

                if (resData.success) {
                    if (window.showToast) showToast('Success', 'Thank you! Your verified review is live.', 'success');
                    modal.style.display = 'none';
                    document.body.style.overflow = '';
                    // Refresh data
                    renderRatingsDistribution(productId);
                    renderCustomerReviews(productId);
                    // Reset
                    document.getElementById('reviewText').value = '';
                    selectedRating = 0;
                    stars.forEach(s => s.classList.remove('active'));
                    previewContainer.style.display = 'none';
                } else {
                    if (window.showToast) showToast('Notice', resData.message, 'error');
                }
            } catch (err) {
                if (window.showToast) showToast('Error', 'Network error. Please try again.', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Review';
            }
        };
    }
});

// Quantity controls (if not already handled)
document.addEventListener('DOMContentLoaded', () => {
    const quantityBlock = document.querySelector('.quantity-block');
    if (!quantityBlock) return;

    const minusBtn = quantityBlock.querySelector('.ph-minus');
    const plusBtn = quantityBlock.querySelector('.ph-plus');
    const quantityDisplay = quantityBlock.querySelector('.quantity');

    if (minusBtn && plusBtn && quantityDisplay) {
        minusBtn.addEventListener('click', () => {
            let current = parseInt(quantityDisplay.textContent) || 1;
            if (current > 1) {
                quantityDisplay.textContent = current - 1;
            }
        });

        plusBtn.addEventListener('click', () => {
            let current = parseInt(quantityDisplay.textContent) || 1;
            quantityDisplay.textContent = current + 1;
        });
    }
});
