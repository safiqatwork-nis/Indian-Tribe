/**
 * Home Categories Handler - REFINED BOUTIQUE VERSION
 * Fetches categories and products to populate "Curated For Calm & Care" section
 */

window.dynamicProductCache = window.dynamicProductCache || {};
let homeCategories = [];
let homeProducts = [];

document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("highlights-tab-container")) return;
    loadHomeData();

    // Intersection Observer for animations
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el));
});

async function loadHomeData() {
    console.log("🔍 [HomeCategories] Starting Smart loadHomeData...");

    // THE API BASE must be the production one if running locally on port 5503
    const API_BASES = [
        "https://indiantribe.brandmindz.com/routes/auth/shop",
        "https://indiantribe.brandmindz.com/routes/auth/shop"
    ];

    let catData = null;
    let prodData = null;
    let workingBase = null;

    try {
        // Try each base until one works
        for (const base of API_BASES) {
            console.log(`📡 [HomeCategories] Checking API Base: ${base}`);

            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000);

                const res = await fetch(`${base}/get_categories.php`, {
                    signal: controller.signal,
                    mode: 'cors'
                });

                clearTimeout(timeoutId);

                if (res.ok) {
                    const json = await res.json().catch(() => null);
                    if (json && json.success) {
                        catData = json;
                        workingBase = base;
                        console.log(`✅ [HomeCategories] SUCCESS! Using: ${base}`);
                        window.SHOP_API_BASE = base;
                        break;
                    }
                } else {
                    console.warn(`❌ [HomeCategories] Base ${base} returned ${res.status}`);
                    if (res.status === 404 && base.includes('brandmindz.com')) {
                        console.error("🚨 CRITICAL: get_categories.php seems to be MISSING from the production server!");
                    }
                }
            } catch (e) {
                console.warn(`⚠️ [HomeCategories] Connection failed to ${base}:`, e.message);
            }
        }

        if (catData) {
            homeCategories = catData.categories;
            // Fetch products from the same base
            const prodRes = await fetch(`${workingBase}/get_products.php?limit=100`).catch(() => null);
            if (prodRes && prodRes.ok) {
                const json = await prodRes.json().catch(() => null);
                if (json && json.success) homeProducts = json.products;
            }
        } else {
            // Final fallback: try to extract categories from products if products work but categories don't
            console.log("Attempting fallback: Extracting categories from products...");
            const prodRes = await fetch(`${API_BASES[0]}/get_products.php`).catch(() => null);
            if (prodRes && prodRes.ok) {
                const json = await prodRes.json().catch(() => null);
                if (json && json.success && json.products) {
                    // Create unique categories from products
                    const uniqueCats = {};
                    json.products.forEach(p => {
                        if (p.category_id && !uniqueCats[p.category_id]) {
                            uniqueCats[p.category_id] = {
                                id: p.category_id,
                                name: p.category_name || "Category " + p.category_id
                            };
                        }
                    });
                    homeCategories = Object.values(uniqueCats);
                    homeProducts = json.products;
                    console.log("♻️ [HomeCategories] Recovered categories from product data!");
                }
            }
        }

        renderHomeCategories();

    } catch (err) {
        console.error("🔥 [HomeCategories] Critical Error:", err);
    }
}

function getCategoryIcon(name) {
    const n = name.toLowerCase();
    if (n.includes('hair') || n.includes('skin')) return 'ph-sparkle';
    if (n.includes('health')) return 'ph-first-aid-kit';
    if (n.includes('porridge') || n.includes('mix')) return 'ph-bowl-food';
    return 'ph-leaf';
}

function renderHomeCategories() {
    const tabContainer = document.getElementById("highlights-tab-container");
    if (!tabContainer || homeCategories.length === 0) return;

    tabContainer.innerHTML = "";

    // Specific categories to show if possible, else take first few
    const targetNames = ['Hair & Skin', 'Health Care', 'Porridge Mix'];
    let displayCategories = homeCategories.filter(cat =>
        targetNames.some(tn => (cat.name || cat.category_name).includes(tn))
    );

    if (displayCategories.length === 0) {
        displayCategories = homeCategories.slice(0, 3);
    }

    displayCategories.forEach((cat, index) => {
        const isActive = index === 0 ? "active" : "";
        const icon = getCategoryIcon(cat.name || cat.category_name);

        const catHtml = `
            <div class="boutique-cat-item ${isActive}" data-category-id="${cat.id}">
                <i class="ph-bold ${icon}"></i>
                <span>${cat.name || cat.category_name}</span>
            </div>
        `;
        tabContainer.insertAdjacentHTML("beforeend", catHtml);
    });

    if (displayCategories.length > 0) {
        renderCategoryProducts(displayCategories[0].id);
    }

    tabContainer.addEventListener("click", (e) => {
        const item = e.target.closest(".boutique-cat-item");
        if (!item || item.classList.contains('active')) return;

        tabContainer.querySelectorAll(".boutique-cat-item").forEach(t => t.classList.remove("active"));
        item.classList.add("active");

        renderCategoryProducts(item.dataset.categoryId);
    });
}

function renderCategoryProducts(categoryId) {
    const grid = document.getElementById("boutiqueProductGrid");
    if (!grid) return;

    // Sort by ID descending (newest products first) and take only 2
    const products = homeProducts
        .filter(p => String(p.category_id) === String(categoryId))
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 2);

    // Destroy existing Swiper BEFORE modifying DOM to prevent stale references
    if (window.boutiqueSwiper) {
        try { window.boutiqueSwiper.destroy(true, true); } catch (e) { }
        window.boutiqueSwiper = null;
    }

    // Clean up Swiper-added classes on the container
    const swiperEl = document.querySelector('.boutique-swiper');
    if (swiperEl) {
        swiperEl.classList.remove('swiper-initialized', 'swiper-horizontal', 'swiper-pointer-events');
    }

    // Fade out effect
    grid.style.opacity = '0';
    grid.style.transform = 'translateY(10px)';

    setTimeout(() => {
        grid.innerHTML = "";

        if (products.length === 0) {
            grid.innerHTML = "<p class='text-center w-full col-span-full opacity-50'>No products found in this category.</p>";
            grid.style.opacity = '1';
            grid.style.transform = 'translateY(0)';
            return;
        }

        products.forEach((product, index) => {
            let image = "assets/images/no-image.jpg";
            if (Array.isArray(product.images) && product.images.length > 0) {
                const img = product.images[0];
                if (img && img !== "__EMPTY__") {
                    image = img.startsWith("http") ? img : `https://indiantribe.brandmindz.com/routes/uploads/products/${img}`;
                }
            } else if (product.image) {
                image = product.image.startsWith("http") ? product.image : `https://indiantribe.brandmindz.com/routes/uploads/products/${product.image}`;
            }

            const cleanPrice = (val) => {
                if (val === undefined || val === null || val === "") return null;
                const cleaned = String(val).replace(/[₹Rs, \s]/g, "");
                const num = parseFloat(cleaned);
                return isNaN(num) ? null : num;
            };

            const findPrice = (p) => {
                let amt = null;
                let strike = null;
                if (p.price) amt = cleanPrice(p.price);
                if (Array.isArray(p.variations) && p.variations.length > 0) {
                    const v = p.variations[0];
                    if (v.amount !== undefined) amt = cleanPrice(v.amount);
                    if (v.strike_amount !== undefined) strike = cleanPrice(v.strike_amount);
                }
                return { amt, strike };
            };

            const { amt, strike } = findPrice(product);
            const formatPrice = (val) => {
                if (val === null || val === 0) return null;
                return val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            };

            const displayPrice = formatPrice(amt) || "0.00";
            const displayStrike = (strike && strike > amt) ? formatPrice(strike) : null;
            const rate = parseFloat(product.rate || 0).toFixed(1);

            // DIRECT RENDERING (VERTICAL STACK) - NO SWIPER NEEDED
            const cardHtml = `
                <div class="mini-boutique-card grid-fade-enter" 
                     data-product-id="${product.id}"
                     style="transition-delay: ${index * 50}ms">
                    
                    <!-- Top Corners -->
                    <div class="mini-card-rating-top">
                        <i class="ph-fill ph-star" style="color: #FFD700;"></i>
                        <span>${rate}</span>
                    </div>
                    <div class="mini-card-wishlist-top add-wishlist-btn-dynamic" data-product-id="${product.id}">
                        <i class="ph ph-heart"></i>
                    </div>

                    <div class="mini-card-img-wrapper" onclick="window.location.href='updated_shop.html?id=${product.id}'">
                        <img src="${image}" alt="${product.name}" class="mini-card-img">
                        <div class="mini-card-overlay-bottom">
                            <div class="mini-card-footer-container">
                                <div class="mini-card-info-slide">
                                    <div class="mini-card-details-left">
                                        <h4 class="mini-card-name">${product.name}</h4>
                                    </div>
                                    <div class="mini-card-details-right">
                                        <div class="mini-card-price-block">
                                            ${displayStrike ? `<span class="mini-card-origin-price">₹${displayStrike}</span>` : ''}
                                            <span class="mini-card-price">₹${displayPrice}</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="mini-card-actions-slide" onclick="event.stopPropagation();">
                                    <button class="mini-card-cart-icon-btn add-cart-btn-dynamic boutique-cart-btn" data-product-id="${product.id}" title="Add to Cart">
                                        <i class="ph ph-shopping-cart-simple"></i>
                                    </button>
                                    <button class="mini-card-buy-btn" onclick="window.location.href='updated_shop.html?id=${product.id}';">
                                        Buy Now
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            grid.insertAdjacentHTML("beforeend", cardHtml);
        });

        // RE-INITIALIZE GRID (MOBILE IS VERTICAL FLEX VIA CSS)
        grid.removeAttribute('style');
        grid.classList.remove('swiper-wrapper');

        const swiperContainer = document.querySelector('.boutique-swiper');
        if (swiperContainer) {
            swiperContainer.classList.remove('swiper');
            swiperContainer.style.height = 'auto';
            swiperContainer.style.overflow = 'visible';
        }

        setTimeout(() => {
            // No Swiper needed for vertical one-by-one layout
            if (window.boutiqueSwiper) {
                try { window.boutiqueSwiper.destroy(true, true); } catch (e) { }
                window.boutiqueSwiper = null;
            }

            // Trigger entrance animations
            grid.querySelectorAll('.mini-boutique-card').forEach(card => {
                card.classList.add('grid-fade-active');
            });

            grid.style.opacity = '1';
            grid.style.transform = 'translateY(0)';

            if (window.syncAllUI) {
                window.syncAllUI();
            }
        }, 100);

    }, 300);
}

// Boutique Card Interactions (Feedback / Animation)
document.addEventListener("click", (e) => {
    const cartBtn = e.target.closest(".boutique-cart-btn");
    if (!cartBtn) return;

    // Trigger visual feedback (Green highlight and bounce animation)
    cartBtn.classList.add("active-success");

    // Remove after animation completes
    setTimeout(() => {
        cartBtn.classList.remove("active-success");
    }, 1500);
});
