/**
 * Featured Section Loader for index.html (Toys Kid Section)
 * Populates #featuredLeft and #featuredRight with dynamic product data.
 */

document.addEventListener("DOMContentLoaded", async () => {
    const featuredLeft = document.getElementById("featuredLeft");
    const featuredRight = document.getElementById("featuredRight");

    if (!featuredLeft || !featuredRight) return;

    const SHOP_API_BASE = "https://indiantribe.brandmindz.com/routes/auth/shop";

    try {
        // Fetch products
        const response = await fetch(`${SHOP_API_BASE}/get_products.php?limit=100`);
        const data = await response.json();

        if (!data.success || !Array.isArray(data.products)) {
            console.error("Featured Section: Failed to load products");
            return;
        }

        // Filter for relevant products (e.g., kids category or just latest)
        // Adjust filter logic as needed based on actual category names
        // For now, taking first 4 products to ensure display
        let products = data.products.filter(p => {
            const cat = (p.category_name || p.category || "").toLowerCase();
            // Adjust string matching as needed
            return cat.includes("kid") || cat.includes("toy") || cat.includes("infant") || cat.includes("baby");
        });

        // Fallback if no specific kids products found
        if (products.length === 0) {
            products = data.products.slice(0, 4);
        } else {
            products = products.slice(0, 4);
        }

        // Store products globally for index.html quick-view logic
        window.featuredProducts = products;

        // Clear containers
        featuredLeft.innerHTML = "";
        featuredRight.innerHTML = "";

        products.forEach((product, index) => {
            const isActive = index === 0 ? "active" : "";

            // Helper to process image URL
            const getImageUrl = (img) => {
                if (!img) return "assets/images/no-image.jpg";
                return img.startsWith("http") ? img : `https://indiantribe.brandmindz.com/routes/uploads/products/${img}`;
            };

            // Get 1st and 2nd images
            const image1 = (product.images && product.images.length > 0) ? getImageUrl(product.images[0]) : "assets/images/no-image.jpg";
            const image2 = (product.images && product.images.length > 1) ? getImageUrl(product.images[1]) : image1; // Fallback to image1 if no 2nd image

            const price = product.price || 0;
            const originPrice = product.origin_price || "";
            const name = product.name || "Product";
            const desc = product.description || "Premium quality product for your kids.";

            // 1. Populate Left Image (#featuredLeft) - Uses Image 1
            const leftHtml = `
                <div class="bg-img w-full aspect-square rounded-[20px] overflow-hidden ${isActive} transition-opacity duration-500 ease-in-out" data-item="${product.id}">
                    <img src="${image1}" alt="${name}" class="w-full h-full object-cover" />
                </div>
            `;
            featuredLeft.insertAdjacentHTML("beforeend", leftHtml);

            // 2. Populate Right Content (#featuredRight -> swiper-wrapper) - Uses Image 2 for the small image
            const rightHtml = `
                <div class="swiper-slide" data-item="${product.id}">
                    <div class="testi-item flex flex-col items-center justify-center xl:px-[80px] md:px-[40px] px-8">
                        
                        <!-- Added Image on Right Side (2nd Image) - Visible on all screens -->
                        <div class="right-image-container w-[280px] aspect-square rounded-xl overflow-hidden mx-auto relative">
                             <!-- Sale Tag (Static for now as per screenshot style) -->
                             <div class="absolute top-2 left-2 bg-[#F3B3B3] text-white text-xs font-bold px-2 py-1 rounded"></div>
                             <img src="${image2}" alt="${name} - Detail" class="w-full h-full object-contain" />
                        </div>

                        <div class="infor mt-6 text-center">
                            <div class="heading6 text-center">${name}</div>
                            <div class="text-secondary text-center mt-1">₹${price}</div>
                            
                            <!-- Star Ratings -->
                            <div class="flex items-center justify-center gap-1 mt-2">
                                <div class="rate flex text-yellow text-sm">
                                    ${(() => {
                    const rating = parseFloat(product.average_rating || 0);
                    let stars = "";
                    for (let i = 1; i <= 5; i++) {
                        if (i <= rating) stars += '<i class="ph-fill ph-star"></i>';
                        else if (i - 0.5 <= rating) stars += '<i class="ph-fill ph-star-half"></i>';
                        else stars += '<i class="ph-bold ph-star"></i>';
                    }
                    return stars;
                })()}
                                </div>
                                <span class="text-xs text-secondary">(${product.total_reviews || 0} reviews)</span>
                            </div>
                        </div>
                        
                        <div class="flex items-center justify-center gap-4 mt-6">
                            <!-- Quick View Button -->
                            <div class="quick-view-btn button-main py-2 px-6 text-sm min-w-[120px] bg-white text-black border border-black hover:bg-black hover:text-white transition-all duration-300 cursor-pointer whitespace-nowrap" 
                                data-index="${index}" data-product-id="${product.id}">
                                Quick View
                            </div>
                            <!-- Add to Cart Button -->
                            <div class="add-cart-btn-dynamic button-main py-2 px-6 text-sm min-w-[120px] bg-black text-white hover:bg-green transition-all duration-300 cursor-pointer whitespace-nowrap" data-product-id="${product.id}">
                                Add To Cart
                            </div>
                        </div>
                    </div>
                </div>
            `;
            featuredRight.insertAdjacentHTML("beforeend", rightHtml);
        });


        // 3. Re-initialize Swiper
        setTimeout(() => {
            if (window.swiperListTestimonialFour) {
                window.swiperListTestimonialFour.destroy(true, true);
            }

            window.swiperListTestimonialFour = new Swiper(".swiper-testimonial-four", {
                navigation: {
                    prevEl: ".swiper-button-prev",
                    nextEl: ".swiper-button-next",
                },
                autoplay: {
                    delay: 5000,
                    disableOnInteraction: false,
                },
                loop: true,
                slidesPerView: 1,
                spaceBetween: 0,
                on: {
                    slideChangeTransitionStart: () => { // Changed to Start for faster response
                        // Sync Left Images
                        const activeSlide = featuredRight.querySelector(".swiper-slide-active");
                        if (activeSlide) {
                            const id = activeSlide.dataset.item;
                            if (id) {
                                const leftImages = featuredLeft.querySelectorAll(".bg-img");
                                leftImages.forEach(img => {
                                    if (img.dataset.item === id) {
                                        img.classList.add("active");
                                        img.style.opacity = '1';
                                        img.style.display = 'block';
                                    } else {
                                        img.classList.remove("active");
                                        img.style.opacity = '0';
                                        img.style.display = 'none';
                                    }
                                });
                            }
                        }
                    },
                },
            });

            // Sync UI state for new elements
            if (window.syncAllUI) {
                window.syncAllUI();
            }
        }, 100);

    } catch (err) {
        console.error("Featured Section Error:", err);
    }
});
