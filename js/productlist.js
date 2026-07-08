const SHOP_API_BASE = "https://indiantribe.brandmindz.com/routes/auth/shop";

// Global variables to store data
let allProducts = [];
// Pagination state
let currentPage = 1;
const ITEMS_PER_PAGE = 8;
let allCategories = [];
let selectedCategoryId = null;
let selectedKidsAge = null;
let currentMinPrice = 0;
let currentMaxPrice = 2000;


// Cache products by ID for quick lookups
window.dynamicProductCache = window.dynamicProductCache || {};

function loadDynamicProducts() {
  const container = document.getElementById("productList");
  if (!container) return;

  container.innerHTML = "";

  fetch(`${SHOP_API_BASE}/get_products.php?limit=100`)
    .then((res) => res.json())
    .then((data) => {
      if (!data.success || !Array.isArray(data.products)) return;

      // Store all products globally
      allProducts = data.products;

      // Process and cache products
      allProducts.forEach((product) => {
        const variation =
          (Array.isArray(product.variations) && product.variations[0]) || {};

        const price = variation.amount || product.price;
        const oldPrice = variation.strike_amount || "";

        // Normalize values used by card renderer
        product.price = price;
        product.oldPrice = oldPrice;

        // Cache full product object by id (string key)
        if (product.id != null) {
          window.dynamicProductCache[String(product.id)] = product;
        }
      });

      // Render products (filtered by category if selected)
      renderProducts();

      // Update category counts
      updateCategoryCounts();
    })
    .catch((err) => console.error("Product API Error:", err));
}

function renderProducts() {
  const container = document.getElementById("productList");
  if (!container) return;

  container.innerHTML = "";

  // Filter products by selected category and price range
  let productsToShow = allProducts;
  if (selectedCategoryId && selectedCategoryId !== "all") {
    productsToShow = allProducts.filter(
      (product) => String(product.category_id) === String(selectedCategoryId)
    );
  }

  // Filter by price range
  productsToShow = productsToShow.filter((product) => {
    const price = Number(product.price);
    return price >= currentMinPrice && price <= currentMaxPrice;
  });

  // Filter by Kids Age
  if (selectedKidsAge) {
    productsToShow = productsToShow.filter((product) => {
      return product.kids_age === selectedKidsAge;
    });
  }

  // Pagination calculations
  const totalItems = productsToShow.length;
  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE) || 1;
  // Ensure currentPage is within bounds
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = productsToShow.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  // Render each product (paginated)
  if (paginatedProducts.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-20 text-center">
        <i class="ph ph-magnifying-glass text-6xl text-gray-300 mb-4"></i>
        <h3 class="heading5 text-secondary">No products found</h3>
        <p class="text-secondary2 mt-2">Try adjusting your filters to find what you're looking for.</p>
      </div>
    `;
  } else {
    paginatedProducts.forEach((product) => {
      const cardHtml = renderProductCard(product);
      container.insertAdjacentHTML("beforeend", cardHtml);

      const cardEl = container.lastElementChild;
      if (cardEl && product.id != null) {
        cardEl.classList.add("dynamic-product-card");
        cardEl.dataset.productId = String(product.id);
      }
    });
  }

  // Render pagination controls
  renderPagination(totalPages);

  // Render active filters display
  renderActiveFilters();


}

function renderPagination(totalPages) {
  const paginationContainer = document.querySelector('.list-pagination');
  if (!paginationContainer) return;
  paginationContainer.innerHTML = '';
  // Prev button
  const prevBtn = document.createElement('button');
  prevBtn.textContent = 'Prev';
  if (currentPage <= 1) prevBtn.classList.add('disabled');
  prevBtn.onclick = () => {
    if (currentPage > 1) {
      currentPage--;
      renderProducts();
    }
  };
  paginationContainer.appendChild(prevBtn);
  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement('button');
    btn.textContent = i;
    if (i === currentPage) btn.classList.add('active');
    btn.onclick = () => {
      currentPage = i;
      renderProducts();
    };
    paginationContainer.appendChild(btn);
  }
  // Next button
  const nextBtn = document.createElement('button');
  nextBtn.textContent = 'Next';
  if (currentPage >= totalPages) nextBtn.classList.add('disabled');
  nextBtn.onclick = () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderProducts();
    }
  };
  paginationContainer.appendChild(nextBtn);
}

/**
 * Load categories from API
 */
function loadCategories() {
  fetch(`${SHOP_API_BASE}/get_categories.php`)
    .then((res) => res.json())
    .then((data) => {
      if (!data.success || !Array.isArray(data.categories)) {
        console.error("Categories API Error: Invalid response", data);
        return;
      }

      // Store categories globally
      allCategories = data.categories;

      // Render category list
      renderCategoryList();

      // Setup click handlers
      setupCategoryClickHandlers();

      // Check for category query param and filter if present
      const urlParams = new URLSearchParams(window.location.search);
      const categoryParam = urlParams.get('category');

      if (categoryParam) {
        // Robust matching helper
        const normalize = (str) => {
          return (str || "").replace(/&amp;/g, '&').replace(/\s+/g, ' ').toLowerCase().trim();
        };

        const targetCategory = allCategories.find(c => {
          const dbName = normalize(c.name || c.category_name);
          const paramName = normalize(categoryParam);

          // Direct match or partial match (for safety)
          return dbName === paramName || (paramName.includes("hair") && paramName.includes("skin") && dbName.includes("hair") && dbName.includes("skin"));
        });

        if (targetCategory) {
          selectedCategoryId = String(targetCategory.id);
          console.log("🔗 URL Category Filter Applied:", targetCategory.name, "ID:", selectedCategoryId);

          // Update active state in sidebar
          const categoryList = document.getElementById("categoryList");
          if (categoryList) {
            categoryList.querySelectorAll(".tab-item").forEach((item) => {
              item.classList.remove("active");
            });
            const activeItem = categoryList.querySelector(`[data-category-id="${selectedCategoryId}"]`);
            if (activeItem) activeItem.classList.add("active");
          }

          // Render with new filter
          renderProducts();
        }
      }
    })
    .catch((err) => console.error("Categories API Error:", err));
}

/**
 * Render category list in the sidebar
 */
function renderCategoryList() {
  const categoryList = document.getElementById("categoryList");
  if (!categoryList) return;

  // Keep the "All Products" option and clear the rest
  categoryList.innerHTML = `
    <div class="item tab-item flex items-center justify-between cursor-pointer active"
        data-category-id="all">
      <div class="type-name text-secondary has-line-before hover:text-black capitalize">
        All Products</div>
      <div class="text-secondary2 number">0</div>
    </div>
  `;

  // Add each category from API
  allCategories.forEach((category) => {
    const categoryItem = document.createElement("div");
    categoryItem.className = "item tab-item flex items-center justify-between cursor-pointer";
    categoryItem.dataset.categoryId = String(category.id);

    categoryItem.innerHTML = `
      <div class="type-name text-secondary has-line-before hover:text-black capitalize">
        ${category.name || category.category_name || "Unknown"}
      </div>
      <div class="text-secondary2 number">0</div>
    `;

    categoryList.appendChild(categoryItem);
  });

  // Update counts after rendering
  updateCategoryCounts();
}

/**
 * Update product counts for each category
 */
function updateCategoryCounts() {
  const categoryList = document.getElementById("categoryList");
  if (!categoryList) return;

  // Count all products
  const allCount = allProducts.length;
  const allProductsItem = categoryList.querySelector('[data-category-id="all"] .number');
  if (allProductsItem) {
    allProductsItem.textContent = String(allCount);
  }

  // Count products per category
  allCategories.forEach((category) => {
    const count = allProducts.filter(
      (product) => String(product.category_id) === String(category.id)
    ).length;

    const categoryItem = categoryList.querySelector(
      `[data-category-id="${category.id}"] .number`
    );
    if (categoryItem) {
      categoryItem.textContent = String(count);
    }
  });
}

/**
 * Setup click handlers for category filtering
 */
function setupCategoryClickHandlers() {
  const categoryList = document.getElementById("categoryList");
  if (!categoryList) return;

  categoryList.addEventListener("click", (e) => {
    const categoryItem = e.target.closest(".tab-item");
    if (!categoryItem) return;

    const categoryId = categoryItem.dataset.categoryId;
    if (!categoryId) return;

    // Update selected category
    selectedCategoryId = categoryId;

    // Update active state
    categoryList.querySelectorAll(".tab-item").forEach((item) => {
      item.classList.remove("active");
    });
    categoryItem.classList.add("active");

    // Re-render products with filter
    renderProducts();
  });

  // Setup price range click handlers
  const rangeInputs = document.querySelectorAll(".range-input input");
  rangeInputs.forEach((input) => {
    input.addEventListener("input", () => {
      const rangeMin = document.querySelector(".range-min");
      const rangeMax = document.querySelector(".range-max");
      if (rangeMin && rangeMax) {
        currentMinPrice = parseInt(rangeMin.value);
        currentMaxPrice = parseInt(rangeMax.value);
        renderProducts();
      }
    });
  });
}

/**
 * Render active filters section
 */
function renderActiveFilters() {
  const section = document.getElementById("activeFiltersSection");
  const container = document.querySelector(".list-filtered");
  if (!section || !container) return;

  container.innerHTML = "";

  const isCategoryActive = selectedCategoryId && selectedCategoryId !== "all";
  const isKidsAgeActive = !!selectedKidsAge;
  const isPriceActive = currentMinPrice > 0 || currentMaxPrice < 2000;

  if (!isCategoryActive && !isPriceActive && !isKidsAgeActive) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";

  // Category Filter Badge
  if (isCategoryActive) {
    const category = allCategories.find(c => String(c.id) === String(selectedCategoryId));
    const categoryName = category ? (category.name || category.category_name) : "Category";

    container.insertAdjacentHTML("beforeend", `
      <div class="item flex items-center px-4 py-2 gap-2 bg-white rounded-full capitalize text-sm font-semibold border border-black group hover:bg-black hover:text-white transition-all duration-300">
        <span>Category: ${categoryName}</span>
        <i class="ph ph-x cursor-pointer remove-category-filter"></i>
      </div>
    `);
  }

  // Kids Age Filter Badge
  if (isKidsAgeActive) {
    let label = selectedKidsAge;
    if (label === '0-6') label = 'Infants (0-6 months)';
    else if (label === '6-9') label = 'Crawlers (6-9 months)';
    else if (label === '9-36') label = 'Toddlers (9-36 months)';
    else if (label === '36-144') label = 'Kids (3-12 years)';

    container.insertAdjacentHTML("beforeend", `
      <div class="item flex items-center px-4 py-2 gap-2 bg-white rounded-full capitalize text-sm font-semibold border border-black group hover:bg-black hover:text-white transition-all duration-300">
        <span>Age: ${label}</span>
        <i class="ph ph-x cursor-pointer remove-kids-age-filter"></i>
      </div>
    `);
  }

  // Price Filter Badge
  if (isPriceActive) {
    container.insertAdjacentHTML("beforeend", `
      <div class="item flex items-center px-4 py-2 gap-2 bg-white rounded-full capitalize text-sm font-semibold border border-black group hover:bg-black hover:text-white transition-all duration-300">
        <span>Price: ₹${currentMinPrice} - ₹${currentMaxPrice}</span>
        <i class="ph ph-x cursor-pointer remove-price-filter"></i>
      </div>
    `);
  }

  // Clear All Button
  container.insertAdjacentHTML("beforeend", `
    <div class="clear-btn flex items-center px-4 py-2 gap-2 rounded-full border border-black cursor-pointer hover:bg-black hover:text-white transition-all duration-300 ml-4">
      <i class="ph ph-x"></i>
      <span class="text-xs font-bold uppercase">Clear All</span>
    </div>
  `);

  // Event Listeners for removal
  const removeCategory = container.querySelector(".remove-category-filter");
  if (removeCategory) {
    removeCategory.onclick = () => {
      selectedCategoryId = "all";
      // Update sidebar active state
      const categoryList = document.getElementById("categoryList");
      if (categoryList) {
        categoryList.querySelectorAll(".tab-item").forEach(item => {
          item.classList.toggle("active", item.dataset.categoryId === "all");
        });
      }
      renderProducts();
    };
  }

  const removePrice = container.querySelector(".remove-price-filter");
  if (removePrice) {
    removePrice.onclick = () => {
      currentMinPrice = 0;
      currentMaxPrice = 2000;
      // Reset sliders
      const rangeMin = document.querySelector(".range-min");
      const rangeMax = document.querySelector(".range-max");
      const progress = document.querySelector(".tow-bar-block .progress");
      const minPriceLabel = document.querySelector(".min-price");
      const maxPriceLabel = document.querySelector(".max-price");

      if (rangeMin) rangeMin.value = 0;
      if (rangeMax) rangeMax.value = 2000;
      if (progress) {
        progress.style.left = "0%";
        progress.style.right = "0%";
      }
      if (minPriceLabel) minPriceLabel.innerHTML = "₹0";
      if (maxPriceLabel) maxPriceLabel.innerHTML = "₹2000";

      renderProducts();
    };
  }

  const removeKidsAge = container.querySelector(".remove-kids-age-filter");
  if (removeKidsAge) {
    removeKidsAge.onclick = () => {
      selectedKidsAge = null;
      // Clean URL param without reload
      const url = new URL(window.location);
      url.searchParams.delete('kids_age');
      window.history.pushState({}, '', url);

      renderProducts();
    };
  }

  const clearAllFilters = container.querySelector(".clear-btn");
  if (clearAllFilters) {
    clearAllFilters.onclick = () => {
      selectedCategoryId = "all";
      selectedKidsAge = null;
      currentMinPrice = 0;
      currentMaxPrice = 2000;

      // Clean URL param without reload
      const url = new URL(window.location);
      url.searchParams.delete('kids_age');
      window.history.pushState({}, '', url);

      // Reset Category UI
      const categoryList = document.getElementById("categoryList");
      if (categoryList) {
        categoryList.querySelectorAll(".tab-item").forEach(item => {
          item.classList.toggle("active", item.dataset.categoryId === "all");
        });
      }

      // Reset Price UI
      const rangeMin = document.querySelector(".range-min");
      const rangeMax = document.querySelector(".range-max");
      const progress = document.querySelector(".tow-bar-block .progress");
      const minPriceLabel = document.querySelector(".min-price");
      const maxPriceLabel = document.querySelector(".max-price");

      if (rangeMin) rangeMin.value = 0;
      if (rangeMax) rangeMax.value = 2000;
      if (progress) {
        progress.style.left = "0%";
        progress.style.right = "0%";
      }
      if (minPriceLabel) minPriceLabel.innerHTML = "₹0";
      if (maxPriceLabel) maxPriceLabel.innerHTML = "₹2000";

      renderProducts();
    };
  }
}

// Initialize filters and products on page load
document.addEventListener("DOMContentLoaded", () => {
  // Wait for main.js to initialize modal elements
  setTimeout(() => {
    loadCategories();
    loadDynamicProducts();
  }, 100);

  // Read kids_age from URL
  const urlParams = new URLSearchParams(window.location.search);
  const kidsAgeParam = urlParams.get('kids_age');
  if (kidsAgeParam) {
    selectedKidsAge = kidsAgeParam;
    console.log("👶 Kids Age Filter Initialized:", selectedKidsAge);
  }
});
