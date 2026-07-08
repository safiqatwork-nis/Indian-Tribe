/**
 * Admin Dashboard Script - Complete Shop API Integration
 * Handles all admin operations: Products, Categories, Orders, Blogs
 */

const API_BASE = "https://indiantribe.brandmindz.com/routes/auth/shop";

// Global variables
let currentUser = null;
let currentShop = null;
let categories = [];
let products = [];
let orders = [];
let blogs = [];

/**
 * Fetch wrapper with CORS configuration and better error handling
 * @param {string} url - The URL to fetch
 * @param {Object} options - Fetch options (method, body, headers, etc.)
 * @returns {Promise<Response>} - The fetch response
 */
async function apiFetch(url, options = {}) {
  // Determine request method (default to GET)
  const method = (options.method || 'GET').toUpperCase();
  
  // Start with base options
  const fetchOptions = {
    method: options.method || 'GET',
    mode: 'cors',
    credentials: 'omit', // Don't send credentials to avoid preflight
  };

  // Handle headers - critical for avoiding unnecessary preflight requests
  // GET requests should NOT have Content-Type header to avoid preflight
  if (options.headers) {
    fetchOptions.headers = { ...options.headers };
  }

  // Only add Content-Type for POST/PUT/PATCH with JSON body (not FormData)
  if (['POST', 'PUT', 'PATCH'].includes(method) && options.body) {
    if (!(options.body instanceof FormData)) {
      // Only set Content-Type if not already set and body is not FormData
      if (!fetchOptions.headers) {
        fetchOptions.headers = {};
      }
      if (!fetchOptions.headers['Content-Type'] && typeof options.body === 'string') {
        fetchOptions.headers['Content-Type'] = 'application/json';
      }
    } else {
      // For FormData, remove Content-Type (browser sets it automatically with boundary)
      if (fetchOptions.headers && fetchOptions.headers['Content-Type']) {
        delete fetchOptions.headers['Content-Type'];
      }
    }
  }

  // Add body if present
  if (options.body) {
    fetchOptions.body = options.body;
  }

  // Copy any other options
  Object.keys(options).forEach(key => {
    if (!['method', 'headers', 'body'].includes(key)) {
      fetchOptions[key] = options[key];
    }
  });

  try {
    const response = await fetch(url, fetchOptions);
    
    // Check if response is ok
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response;
  } catch (error) {
    // Enhanced error message for CORS issues
    if (error.message === 'Failed to fetch' || error.name === 'TypeError') {
      const errorMsg = `CORS Error: The server at ${url} is not allowing cross-origin requests. ` +
        `Please ensure the server sends proper CORS headers (Access-Control-Allow-Origin). ` +
        `Also, avoid opening HTML files directly from file:// - use a local server instead.`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
    throw error;
  }
}

// Make apiFetch globally available for other scripts
window.apiFetch = apiFetch;

// Initialize admin dashboard
document.addEventListener("DOMContentLoaded", () => {
  initializeAdmin();
});

/**
 * Initialize admin dashboard
 */
async function initializeAdmin() {
  try {
    // Check if running from file:// protocol (causes CORS issues)
    if (window.location.protocol === 'file:') {
      console.warn('⚠️ WARNING: Running from file:// protocol may cause CORS errors.');
      console.warn('💡 SOLUTION: Use a local server instead:');
      console.warn('   - Python: python -m http.server 8000');
      console.warn('   - Node.js: npx http-server -p 8000');
      console.warn('   - PHP: php -S localhost:8000');
      console.warn('   Then access at: http://localhost:8000/admin/index.html');
      console.warn('');
      console.warn('⚠️ NOTE: Even with a local server, your API server MUST send CORS headers!');
    }

    // Get current user from session
    if (window.sessionManager) {
      currentUser = window.sessionManager.getCurrentUser();
      if (!currentUser) {
        window.location.href = "login.html";
        return;
      }
    } else {
      // Fallback to localStorage if session manager not available
      const userId = localStorage.getItem("user_id");
      const userName = localStorage.getItem("user_name");
      const userRole = localStorage.getItem("user_role");

      if (!userId) {
        window.location.href = "login.html";
        return;
      }

      currentUser = {
        user_id: userId,
        user_name: userName,
        role: userRole || "admin",
      };
    }

    // Get shop ID from localStorage
    const shopId = localStorage.getItem("shop_id");
    if (!shopId) {
      console.error("No shop ID found");
      showToast("❌ Shop ID not found. Please login again.", "error");
      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);
      return;
    }
    currentShop = { id: shopId };

    console.log("✅ Current user:", currentUser);
    console.log("✅ Current shop:", currentShop);

    // Setup navigation
    console.log("🔧 Setting up navigation...");
    setupNavigation();

    // Load initial data
    console.log("📊 Loading dashboard...");
    await loadDashboard();

    // Setup forms
    console.log("📝 Setting up forms...");
    setupForms();

    // Initialize image upload slots
    console.log("🖼️ Setting up image upload slots...");
    initializeImageUploadSlots();

    console.log("✅ Admin dashboard initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize admin:", error);
  }
}

/**
 * Setup navigation
 */
function setupNavigation() {
  console.log("🔧 Setting up navigation...");

  // Desktop sidebar
  const sidebarLinks = document.querySelectorAll("#adminSidebar .nav-link");
  console.log("📋 Found sidebar links:", sidebarLinks.length);

  sidebarLinks.forEach((link, index) => {
    console.log(
      `🔗 Setting up link ${index + 1}:`,
      link.getAttribute("data-target")
    );
    link.addEventListener("click", function (e) {
      e.preventDefault();
      console.log("🖱️ Link clicked:", this.getAttribute("data-target"));
      handleNavigation(this);
    });
  });

  // Mobile sidebar toggle
  const sidebarToggle = document.getElementById("sidebarToggle");
  if (sidebarToggle) {
    console.log("📱 Setting up mobile sidebar toggle");
    sidebarToggle.addEventListener("click", function () {
      document.getElementById("adminSidebar").classList.toggle("show");
    });
  } else {
    console.log("⚠️ Mobile sidebar toggle not found");
  }

  console.log("✅ Navigation setup complete");
}

/**
 * Handle navigation
 */
function handleNavigation(link) {
  console.log("🔄 Navigation clicked:", link);

  // Remove active class from all links
  document
    .querySelectorAll(".nav-link")
    .forEach((l) => l.classList.remove("active"));
  link.classList.add("active");

  // Hide all sections
  document.querySelectorAll(".section").forEach((s) => {
    s.classList.add("d-none");
    console.log("📦 Hiding section:", s.id);
  });

  // Show target section
  const targetId = link.getAttribute("data-target");
  console.log("🎯 Target section:", targetId);

  const targetSection = document.getElementById(targetId);
  if (targetSection) {
    targetSection.classList.remove("d-none");
    console.log("✅ Showing section:", targetId);
  } else {
    console.error("❌ Section not found:", targetId);
  }

  // Load section data
  switch (targetId) {
    case "dashboard":
      console.log("📊 Loading dashboard...");
      loadDashboard();
      break;
    case "categories":
      console.log("📁 Loading categories...");
      loadCategories();
      break;
    case "products":
      console.log("📦 Loading products...");
      loadProducts();
      break;
    case "orders":
      console.log("🛒 Loading orders...");
      loadOrders();
      break;
    case "blogs":
      console.log("📝 Loading blogs...");
      loadBlogs();
      break;
    case "b2b-enquiries":
      console.log("🏢 Loading B2B enquiries...");
      if (typeof loadB2BEnquiries === "function") {
        loadB2BEnquiries();
      }
      break;
    default:
      console.log("❓ Unknown section:", targetId);
  }
}

/**
 * Load dashboard data
 */
async function loadDashboard() {
  try {
    showLoading("dashboard");

    // Load all data in parallel
    const [productsRes, categoriesRes, ordersRes, blogsRes] = await Promise.all(
      [
        apiFetch(`${API_BASE}/get_my_products.php`),
        apiFetch(`${API_BASE}/get_categories.php`),
        apiFetch(`${API_BASE}/get_orders.php?shop_id=${currentShop.id}`), // Use shop_id for admin orders
        apiFetch(`${API_BASE}/get_blogs.php`),
      ]
    );

    const [productsData, categoriesData, ordersData, blogsData] =
      await Promise.all([
        productsRes.text().then(text => {
          try {
            return JSON.parse(text);
          } catch (e) {
            console.error("Failed to parse products response:", text);
            return { success: false, message: "Invalid response format" };
          }
        }),
        categoriesRes.text().then(text => {
          try {
            return JSON.parse(text);
          } catch (e) {
            console.error("Failed to parse categories response:", text);
            return { success: false, message: "Invalid response format" };
          }
        }),
        ordersRes.text().then(text => {
          try {
            return JSON.parse(text);
          } catch (e) {
            console.error("Failed to parse orders response:", text);
            return { success: false, message: "Invalid response format" };
          }
        }),
        blogsRes.text().then(text => {
          try {
            return JSON.parse(text);
          } catch (e) {
            console.error("Failed to parse blogs response:", text);
            return { success: false, message: "Invalid response format" };
          }
        }),
      ]);

    // Helper to get array from potential response formats
    const getArray = (data, key) => {
      if (Array.isArray(data)) return data;
      if (data && data.success && Array.isArray(data[key])) return data[key];
      if (data && Array.isArray(data.data)) return data.data;
      return [];
    };

    const productsList = getArray(productsData, "products");
    const categoriesList = getArray(categoriesData, "categories");
    const ordersList = getArray(ordersData, "orders");
    const blogsList = getArray(blogsData, "blogs");

    // Calculate additional stats
    const lowStockCount = productsList.filter(p => parseInt(p.stock) < 10).length;
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Start of current week (Sunday)
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const monthlyOrders = ordersList.filter(o => {
      const orderDate = new Date(o.created_at);
      return orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear;
    }).length;

    const weeklyOrders = ordersList.filter(o => {
      const orderDate = new Date(o.created_at);
      return orderDate >= startOfWeek;
    }).length;

    // Update dashboard cards
    document.getElementById("cardProducts").innerText = productsList.length;
    document.getElementById("cardCategories").innerText = categoriesList.length;
    document.getElementById("cardOrders").innerText = ordersList.length;
    document.getElementById("cardBlogs").innerText = blogsList.length;
    
    // Render Dashboard Overview Chart
    renderDashboardOverviewChart(lowStockCount, monthlyOrders, weeklyOrders);

    // Render Stock Status Tables
    renderStockTables(productsList);

    hideLoading("dashboard");
  } catch (error) {
    console.error("❌ Failed to load dashboard:", error);
    hideLoading("dashboard");
    showToast("❌ Failed to load dashboard data", "error");
  }
}

/**
 * Render Dashboard Overview Chart
 */
let dashboardOverviewChart = null;
function renderDashboardOverviewChart(lowStock, monthlyOrders, weeklyOrders) {
  const canvas = document.getElementById("dashboardOverviewChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  
  if (dashboardOverviewChart) {
    dashboardOverviewChart.destroy();
  }

  dashboardOverviewChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Low Stock', 'Orders (Month)', 'Orders (Week)'],
      datasets: [{
        label: 'Dashboard Overview',
        data: [lowStock, monthlyOrders, weeklyOrders],
        backgroundColor: [
          'rgba(239, 68, 68, 0.8)', // Danger/Red
          'rgba(59, 130, 246, 0.8)', // Info/Blue
          'rgba(16, 185, 129, 0.8)'  // Success/Green
        ],
        borderRadius: 8,
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#0f172a',
          titleFont: { size: 14, weight: 'bold' },
          bodyFont: { size: 13 },
          padding: 12,
          cornerRadius: 8,
          displayColors: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            stepSize: 1,
            font: { size: 12 }
          },
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          }
        },
        x: {
          ticks: {
            font: { size: 12, weight: '600' }
          },
          grid: {
            display: false
          }
        }
      }
    }
  });
}

/**
 * Render Stock Status Tables
 */
function renderStockTables(products) {
  const lowStockBody = document.getElementById("lowStockTableBody");
  const midStockBody = document.getElementById("midStockTableBody");
  const healthyStockBody = document.getElementById("healthyStockTableBody");

  if (!lowStockBody || !midStockBody || !healthyStockBody) return;

  // Clear tables
  lowStockBody.innerHTML = "";
  midStockBody.innerHTML = "";
  healthyStockBody.innerHTML = "";

  // Filter and sort products
  const lowStock = products.filter(p => parseInt(p.stock) < 10).sort((a, b) => parseInt(a.stock) - parseInt(b.stock));
  const midStock = products.filter(p => parseInt(p.stock) >= 10 && parseInt(p.stock) <= 50).sort((a, b) => parseInt(a.stock) - parseInt(b.stock));
  const healthyStock = products.filter(p => parseInt(p.stock) > 50).sort((a, b) => parseInt(b.stock) - parseInt(a.stock));

  // Helper to render rows
  const renderRows = (list, container, badgeClass) => {
    if (list.length === 0) {
      container.innerHTML = `<tr><td colspan="2" class="text-center p-3 text-muted">No products found</td></tr>`;
      return;
    }
    list.forEach(p => {
      container.innerHTML += `
        <tr>
          <td>
            <div class="d-flex align-items-center">
              <span class="fw-600 text-dark small">${p.name}</span>
            </div>
          </td>
          <td>
            <span class="badge ${badgeClass}">${p.stock}</span>
          </td>
        </tr>
      `;
    });
  };

  renderRows(lowStock, lowStockBody, "bg-danger text-white");
  renderRows(midStock, midStockBody, "bg-warning text-dark");
  renderRows(healthyStock, healthyStockBody, "bg-success text-white");
}

/**
 * Load categories
 */
async function loadCategories() {
  try {
    showLoading("categories");

    const response = await apiFetch(
      `${API_BASE}/get_categories.php`
    );

    const responseText = await response.text();
    let data;

    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse categories response:", responseText);
      data = { success: false, categories: [] };
    }

    const list = document.getElementById("categoryList");
    const countBadge = document.getElementById("categoryCount");

    list.innerHTML = "";

    // Robust format handling: check for data.categories or if data itself is an array
    let categoryArray = [];
    if (Array.isArray(data)) {
      categoryArray = data;
    } else if (data && data.success && Array.isArray(data.categories)) {
      categoryArray = data.categories;
    } else if (data && Array.isArray(data.data)) {
      categoryArray = data.data;
    }

    if (categoryArray.length > 0) {
      // SAVE to global
      categories = categoryArray;

      // UPDATE COUNT
      countBadge.textContent = `${categories.length} categories`;

      // SHOW LIST
      categories.forEach((cat) => {
        list.innerHTML += `
          <div class="category-item">
            <div class="category-info">
              <h6>${cat.name}</h6>
              <span class="slug-text"><i class="fas fa-link me-1 small"></i>${cat.slug}</span>
            </div>
                  <div class="category-actions mt-3 pt-3 border-top d-flex justify-content-between">
                      <button class="btn-icon btn-edit" onclick='editCategory(${cat.id}, ${JSON.stringify(cat.name).replace(/'/g, "&#39;")}, ${JSON.stringify(cat.slug).replace(/'/g, "&#39;")})' title="Edit Category">
                          <i class="fas fa-edit"></i>
                      </button>
                      <button class="btn-icon btn-delete" onclick="deleteCategory(${cat.id})" title="Delete Category">
                          <i class="fas fa-trash-alt"></i>
                      </button>
                  </div>
          </div>
        `;
      });

    } else {
      // EMPTY STATE
      countBadge.textContent = `0 categories`;
      list.innerHTML = `
        <div class="text-center p-4">
            <i class="fas fa-folder fa-3x text-muted mb-3"></i>
            <h5>No categories yet</h5>
            <p class="text-muted">Add your first category to get started!</p>
        </div>
      `;
    }

    hideLoading("categories");

  } catch (error) {
    console.error("❌ Failed to load categories:", error);
    hideLoading("categories");
    showToast("❌ Failed to load categories", "error");
  }
}

function editCategory(categoryId) {
  const category = categories.find((c) => c.id == categoryId);
  if (!category) {
    showToast("❌ Category not found", "error");
    return;
  }

  // Fill form
  document.getElementById("catId").value = category.id;
  document.getElementById("catName").value = category.name;
  document.getElementById("catSlug").value = category.slug;

  // Switch UI to edit mode
  switchToEditMode("category");

  // Scroll into view
  document.getElementById("categories").scrollIntoView({ behavior: "smooth" });

  showToast("📝 Category data loaded for editing", "info");
}







// Product subcategory loading moved to admin/js/product/utils.js

// Product category change handler moved to admin-product.js

// NOTE: All product-related functions below are now in admin-product.js
// Keeping them here temporarily for backward compatibility
// TODO: Remove after confirming admin-product.js is loaded

/**
 * Load products
 * @deprecated - Moved to admin-product.js
 */
// Product loading functions moved to admin/js/product/list.js


/**
 * Load orders
 */
async function loadOrders() {
  try {
    showLoading("orders");

    const response = await fetch(
      `${API_BASE}/get_orders.php?shop_id=${currentShop.id}`
    );
    const data = await response.json();

    const list = document.getElementById("orderList");
    list.innerHTML = "";

    if (data.success && data.orders.length > 0) {
      orders = data.orders;
      data.orders.forEach((order) => {
        const statusBadge = getOrderStatusBadge(order.status);
        list.innerHTML += `
                    <div class="card mb-3">
                        <div class="card-body">
                            <div class="row align-items-center">
                                <div class="col-md-3">
                                    <h6 class="mb-1">Order #${
                                      order.order_id
                                    }</h6>
                                    <small class="text-muted">${new Date(
                                      order.created_at
                                    ).toLocaleDateString()}</small>
                                </div>
                                <div class="col-md-3">
                                    <p class="mb-1">Customer: ${
                                      order.customer_name || "N/A"
                                    }</p>
                                    <small class="text-muted">${
                                      order.customer_email || "N/A"
                                    }</small>
                                </div>
                                <div class="col-md-2 text-center">
                                    <h6 class="text-success mb-1">₹${
                                      order.total_amount
                                    }</h6>
                                    <small class="text-muted">${
                                      order.items_count
                                    } items</small>
                                </div>
                                <div class="col-md-2 text-center">
                                    <span class="badge bg-${statusBadge}">${
          order.status
        }</span>
                                </div>
                                <div class="col-md-2 d-flex gap-1">
                                    <button class="btn btn-sm btn-outline-primary flex-fill" onclick="viewOrder(${order.order_id})">
                                        <i class="fas fa-eye"></i> View
                                    </button>
                                    <button class="btn btn-sm btn-outline-danger" onclick="deleteOrder(${order.order_id})" title="Delete Order">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
      });
    } else {
      list.innerHTML = `
                <div class="text-center p-4">
                    <i class="fas fa-shopping-cart fa-3x text-muted mb-3"></i>
                    <h5>No orders yet</h5>
                    <p class="text-muted">Orders will appear here when customers place them!</p>
                </div>
            `;
    }

    hideLoading("orders");
  } catch (error) {
    console.error("❌ Failed to load orders:", error);
    hideLoading("orders");
    showToast("❌ Failed to load orders", "error");
  }
}

/**
 * Load blogs
 */
async function loadBlogs() {
  try {
    showLoading("blogs");

    const response = await fetch(`${API_BASE}/get_blogs.php`);
    const data = await response.json();

    const list = document.getElementById("blogList");
    list.innerHTML = "";

    if (data.success && data.blogs.length > 0) {
      blogs = data.blogs;
      console.log("Blogs loaded:", blogs.length);
      if (blogs.length > 0) {
        console.log("Sample blog object:", blogs[0]);
        console.log("Blog keys:", Object.keys(blogs[0]));
      }
      data.blogs.forEach((blog) => {
        list.innerHTML += `
                    <div class="card mb-3">
                        <div class="card-body">
                            <div class="row align-items-center">
                                <div class="col-md-2">
                                    ${
                                      blog.image
                                        ? `<img src="${blog.image.startsWith('http') ? blog.image : 'https://indiantribe.brandmindz.com/routes/auth/uploads/blogs/' + blog.image}" 
                                              class="img-fluid rounded" style="height: 80px; object-fit: cover;">`
                                        : `<div class="bg-light rounded d-flex align-items-center justify-content-center" style="height: 80px;">
                                            <i class="fas fa-image text-muted"></i>
                                        </div>`
                                    }
                                </div>
                                <div class="col-md-8">
                                    <h6 class="mb-1">${blog.title}</h6>
                                    <div class="text-muted mb-1" style="max-height: 60px; overflow: hidden;">
                                        ${
                                          blog.content && blog.content.trim()
                                            ? (() => {
                                                // Strip HTML tags and get plain text
                                                const plainText = blog.content.replace(/<[^>]*>/g, '');
                                                const truncated = plainText.substring(0, 150);
                                                return truncated + (plainText.length > 150 ? "..." : "");
                                              })()
                                            : "<em class='text-muted'>No content available</em>"
                                        }
                                    </div>
                                    <small class="text-muted">
                                        <strong>Slug:</strong> ${blog.slug} | 
                                        <strong>Created:</strong> ${new Date(blog.created_at || blog.createdAt || Date.now()).toLocaleDateString()}
                                    </small>
                                </div>
                                <div class="col-md-2">
                                    <div class="btn-group-vertical w-100">
                                        <button class="btn btn-sm btn-outline-primary" onclick="editBlog(${
                                          blog.id
                                        })">
                                            <i class="fas fa-edit"></i> Edit
                                        </button>
                                        <button class="btn btn-sm btn-outline-danger" onclick="deleteBlog(${
                                          blog.id
                                        })">
                                            <i class="fas fa-trash"></i> Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
      });
    } else {
      list.innerHTML = `
                <div class="text-center p-4">
                    <i class="fas fa-blog fa-3x text-muted mb-3"></i>
                    <h5>No blogs yet</h5>
                    <p class="text-muted">Add your first blog post to get started!</p>
                </div>
            `;
    }

    hideLoading("blogs");
  } catch (error) {
    console.error("❌ Failed to load blogs:", error);
    hideLoading("blogs");
    showToast("❌ Failed to load blogs", "error");
  }
}

/**
 * Setup forms
 */
function setupForms() {
  // Category form
  const categoryForm = document.getElementById("categoryForm");
  if (categoryForm) {
    categoryForm.addEventListener("submit", handleCategorySubmit);
    // Additional prevention
    categoryForm.onsubmit = function (e) {
      e.preventDefault();
      return false;
    };
  }

  // 🔥 CATEGORY — Save button (important)
  const categorySaveBtn = document.getElementById("categorySaveBtn");
  if (categorySaveBtn) {
    categorySaveBtn.addEventListener("click", () => {
      saveEdit("category");
    });
  }

  // 🔥 CATEGORY — Cancel button
  const categoryCancelBtn = document.getElementById("categoryCancelBtn");
  if (categoryCancelBtn) {
    categoryCancelBtn.addEventListener("click", () => {
      switchToAddMode("category");
    });
  }

  // Product form
  const productForm = document.getElementById("productForm");
  if (productForm) {
    productForm.addEventListener("submit", handleProductSubmit);
    // Additional prevention
    productForm.onsubmit = function (e) {
      e.preventDefault();
      return false;
    };
  }

  // Initialize price variations
  initializePriceVariations();

  // Product save button
  const productSaveBtn = document.getElementById('productSaveBtn');
  if (productSaveBtn) {
    productSaveBtn.addEventListener('click', handleProductSave);
  }

  // Product cancel button
  const productCancelBtn = document.getElementById('productCancelBtn');
  if (productCancelBtn) {
    productCancelBtn.addEventListener('click', handleProductCancel);
  }

  // Blog form
  const blogForm = document.getElementById("blogForm");
  if (blogForm) {
    blogForm.addEventListener("submit", handleBlogSubmit);
    // Additional prevention
    blogForm.onsubmit = function (e) {
      e.preventDefault();
      return false;
    };
  }
}


/**
 * Handle category form submission
 */
async function handleCategorySubmit(e) {
  e.preventDefault();
  e.stopPropagation();

  console.log("Category form submitted, preventing default behavior");

  const formData = new FormData(e.target);

  try {
    showLoading("categories");
    setButtonLoading("categorySubmitBtn", true, "Adding...");

    const response = await fetch(`${API_BASE}/add_category.php`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    hideLoading("categories");
    setButtonLoading("categorySubmitBtn", false);

    if (data.success) {
      showToast("✅ Category added successfully!", "success");
      e.target.reset();
      loadCategories();
    } else {
      showToast("❌ " + data.message, "error");
    }
  } catch (error) {
    console.error("❌ Failed to add category:", error);
    hideLoading("categories");
    setButtonLoading("categorySubmitBtn", false);
    showToast("❌ Failed to add category", "error");
  }

  return false; // Additional prevention
}

/**
 * Handle product form submission
 * @deprecated - Moved to admin-product.js
 */
// Product submit handler moved to admin/js/product/add.js

/**
 * Handle blog form submission
 */
async function handleBlogSubmit(e) {
  e.preventDefault();
  e.stopPropagation();

  console.log("Blog form submitted, preventing default behavior");

  const formData = new FormData(e.target);

  try {
    showLoading("blogs");

    const response = await fetch(`${API_BASE}/add_blog.php`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    hideLoading("blogs");

    if (data.success) {
      showToast("✅ Blog added successfully!", "success");
      e.target.reset();
      loadBlogs();
    } else {
      showToast("❌ " + data.message, "error");
    }
  } catch (error) {
    console.error("❌ Failed to add blog:", error);
    hideLoading("blogs");
    showToast("❌ Failed to add blog", "error");
  }

  return false; // Additional prevention
}

/**
 * Delete product
 * @deprecated - Moved to admin-product.js
 */
// Product delete handler moved to admin/js/product/delete.js

/**
 * Utility: Wait until a <select> contains an option with given value
 */
function waitForOption(selectEl, value) {
  return new Promise(resolve => {
    const check = () => {
      const found = Array.from(selectEl.options).some(opt => opt.value === value);
      if (found) resolve(true);
      else setTimeout(check, 25);
    };
    check();
  });
}

/**
 * Edit product
 */
// Product edit handler moved to admin/js/product/edit.js





/**
 * Edit blog
 */
function editBlog(blogId) {
  const blog = blogs.find((b) => b.id == blogId);
  if (!blog) {
    showToast("❌ Blog not found", "error");
    return;
  }

  // Fill form with blog data
  document.getElementById("blogId").value = blog.id;
  document.getElementById("blogTitle").value = blog.title;
  document.getElementById("blogSlug").value = blog.slug;
  document.getElementById("blogContent").value = blog.content || "";

  // Switch to edit mode
  switchToEditMode("blog");

  // Scroll to form
  document.getElementById("blogs").scrollIntoView({ behavior: "smooth" });

  showToast("📝 Blog data loaded for editing", "info");
}

/**
 * Switch to edit mode
 */
function switchToEditMode(type) {
  const formTitle = document.getElementById(`${type}FormTitle`);
  const submitBtn = document.getElementById(`${type}SubmitBtn`);
  const editControls = document.getElementById(`${type}EditControls`);

  // Update form title
  formTitle.innerHTML = `<i class="fas fa-edit text-warning me-2"></i>Edit ${
    type.charAt(0).toUpperCase() + type.slice(1)
  }`;

  // Hide submit button and show edit controls
  submitBtn.style.display = "none";
  editControls.style.display = "block";

  if (type === "category") {

    document.getElementById("categoryFormTitle").innerHTML =
      `<i class="fas fa-edit text-primary me-2"></i>Edit Category`;

    document.getElementById("categorySubmitBtn").style.display = "none";
    document.getElementById("categoryEditControls").style.display = "block";
  }

  // Add event listeners for save and cancel
  setupEditControls(type);
}
window.switchToEditMode = switchToEditMode;


/**
 * Switch back to add mode
 */
function switchToAddMode(type) {
  const formTitle = document.getElementById(`${type}FormTitle`);
  const submitBtn = document.getElementById(`${type}SubmitBtn`);
  const editControls = document.getElementById(`${type}EditControls`);
  
  // Handle different form ID for product
  const formId = type === 'product' ? 'addProductForm' : `${type}Form`;
  const form = document.getElementById(formId);

  // Update form title
  formTitle.innerHTML = `<i class="fas fa-plus-circle text-primary me-2"></i>Add New ${
    type.charAt(0).toUpperCase() + type.slice(1)
  }`;

  // Show submit button and hide edit controls
  submitBtn.style.display = "inline-block";
  editControls.style.display = "none";

  // Reset form
  form.reset();

  // Get the correct ID field name based on type
  let idFieldName;
  switch (type) {
    case "product":
      idFieldName = "prodId";
      break;
    case "category":
      idFieldName = "catId";
      break;
    case "blog":
      idFieldName = "blogId";
      break;
    default:
      idFieldName = `${type}Id`;
  }

  document.getElementById(idFieldName).value = "";

  // Explicitly reset checkboxes for product
  if (type === 'product') {
    const badges = ['prodNew', 'prodBestSeller', 'prodFourthSection'];
    badges.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.checked = false;
    });
    
    // Also reset subcategory if needed
    const subcatSelect = document.getElementById("prodSubcategory");
    if (subcatSelect) {
      subcatSelect.innerHTML = '<option value="">Select Subcategory</option>';
      subcatSelect.removeAttribute('required');
    }
  }
}

/**
 * Setup edit controls
 */
function setupEditControls(type) {
  const saveBtn = document.getElementById(`${type}SaveBtn`);
  const cancelBtn = document.getElementById(`${type}CancelBtn`);

  // Remove existing event listeners
  const newSaveBtn = saveBtn.cloneNode(true);
  const newCancelBtn = cancelBtn.cloneNode(true);
  
  saveBtn.replaceWith(newSaveBtn);
  cancelBtn.replaceWith(newCancelBtn);

  // Add new event listeners
  if (type === 'product') {
      // Use specialized handler for products
      if (typeof handleProductSave === 'function') {
          newSaveBtn.addEventListener('click', handleProductSave);
      } else {
          console.error('handleProductSave not found');
      }
      
      if (typeof handleProductCancel === 'function') {
          newCancelBtn.addEventListener('click', handleProductCancel);
      } else {
          console.error('handleProductCancel not found');
      }
  } else {
      // Generic handler for others
      newSaveBtn.onclick = () => saveEdit(type);
      newCancelBtn.onclick = () => switchToAddMode(type);
  }
}

/**
 * Save edit
 */
async function saveEdit(type) {
  const form = document.getElementById(`${type}Form`);
  const formData = new FormData(form);

  // Get the correct ID field name based on type
  let idFieldName;
  switch (type) {
    case "product":
      idFieldName = "prodId";
      break;
    case "category":
      idFieldName = "catId";
      break;
    case "blog":
      idFieldName = "blogId";
      break;
    default:
      idFieldName = `${type}Id`;
  }

  const id = document.getElementById(idFieldName).value;

  console.log(`Saving edit for ${type}, ID: ${id}`);

  if (!id) {
    showToast("❌ No item selected for editing", "error");
    return;
  }

  try {
    showLoading(type);
    setButtonLoading(`${type}SaveBtn`, true, "Saving...");

    // Add edit flag to form data
    formData.append("edit", "1");
    formData.append("id", id);

    // For products, collect price variations and images
    if (type === "product") {
      console.log('About to collect price variations...');
      formData.append("subcategory_id", document.getElementById("prodSubcategory").value);

      const variations = collectPriceVariations();
      console.log('Collected variations:', variations);
      const variationsJson = JSON.stringify(variations);
      console.log('Sending variations JSON:', variationsJson);
      formData.append('variations', variationsJson);

      // Collect image files from upload slots
      const imageFiles = getImageFiles();
      console.log('Collected image files:', imageFiles.length);
      imageFiles.forEach((file, index) => {
        formData.append(`images[${index}]`, file);
      });
    }

    let endpoint = "";
    switch (type) {
      case "category":
        endpoint = `${API_BASE}/add_category.php`;
        break;
      case "product":
        endpoint = `${API_BASE}/edit_product.php`;
        break;
      case "blog":
        endpoint = `${API_BASE}/add_blog.php`;
        break;
    }

    console.log(`Sending request to: ${endpoint}`);
    
    // Log form data after all fields are added
    console.log("Form data:", Object.fromEntries(formData));
    console.log("Form data entries:");
    for (let [key, value] of formData.entries()) {
      console.log(`  ${key}: ${value} (type: ${typeof value})`);
    }

    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
    });

    const responseText = await response.text();

    let data;
    try {
      data = JSON.parse(responseText);
      console.log("Parsed response data:", data);
    } catch (e) {
      console.error("Failed to parse JSON response:", e);
      console.log("Response was not valid JSON. Raw response:", responseText);
      hideLoading(type);
      setButtonLoading(`${type}SaveBtn`, false);
      showToast("❌ Server returned invalid response", "error");
      return;
    }

    hideLoading(type);
    setButtonLoading(`${type}SaveBtn`, false);

    if (data.success) {
      showToast(
        `✅ ${
          type.charAt(0).toUpperCase() + type.slice(1)
        } updated successfully!`,
        "success"
      );
      switchToAddMode(type);

      // Reload the appropriate list
      switch (type) {
        case "category":
          loadCategories();
          break;
        case "product":
          loadProducts();
          break;
        case "blog":
          loadBlogs();
          break;
      }
    } else {
      showToast("❌ " + data.message, "error");
    }
  } catch (error) {
    console.error(`❌ Failed to update ${type}:`, error);
    hideLoading(type);
    setButtonLoading(`${type}SaveBtn`, false);
    showToast(`❌ Failed to update ${type}`, "error");
  }
}

/**
 * Delete category
 */
async function deleteCategory(categoryId) {
  showPopup(
    "Delete Category",
    "Are you sure you want to delete this category?",
    "warning",
    async () => {
      try {
        const formData = new FormData();
        formData.append("delete", "1");
        formData.append("id", categoryId);

        const response = await fetch(`${API_BASE}/add_category.php`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (data.success) {
          showToast("✅ Category deleted successfully!", "success");
          loadCategories();
        } else {
          showToast("❌ " + data.message, "error");
        }
      } catch (error) {
        console.error("❌ Failed to delete category:", error);
        showToast("❌ Failed to delete category", "error");
      }
    }
  );
}

/**
 * View order details
 */
async function viewOrder(orderId) {
  console.log("Viewing order:", orderId);
  // Find the exact order from the loaded list
  const order = orders.find(o => o.order_id == orderId || o.id == orderId);
  console.log("Order object found:", order);

  if (!order) {
    showToast("❌ Order not found", "error");
    return;
  }

  // Populate modal fields
  document.getElementById("modalOrderId").innerText = `#${order.order_id || order.id}`;
  document.getElementById("modalOrderName").innerText = order.customer_name || "N/A";
  document.getElementById("modalOrderEmail").innerText = order.customer_email || "N/A";
  document.getElementById("modalOrderPhone").innerText = order.customer_phone || "N/A";
  
  const orderDate = new Date(order.created_at || order.order_date).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
  document.getElementById("modalOrderDate").innerText = orderDate;
  
  document.getElementById("modalOrderTotal").innerText = Number(order.total_amount).toLocaleString("en-IN");
  
  // Populate status select dropdown
  const statusSelect = document.getElementById("modalOrderStatusSelect");
  if (statusSelect) {
    // Attempt to match the order status (case-insensitive)
    const options = Array.from(statusSelect.options);
    const match = options.find(opt => opt.value.toLowerCase() === order.status.toLowerCase());
    if (match) {
      statusSelect.value = match.value;
    } else {
      // If none match, add it dynamically
      const newOption = new Option(order.status, order.status);
      statusSelect.add(newOption);
      statusSelect.value = order.status;
    }
  }
  
  // Explicitly handle Address 1 and Address 2
  const addr1 = document.getElementById("modalOrderAddress1");
  const addr2 = document.getElementById("modalOrderAddress2");
  if (addr1) addr1.value = order.address1 || "";
  if (addr2) addr2.value = order.address2 || "";

  // Back-compatibility
  const addrDiv = document.getElementById("modalOrderAddress");
  if (addrDiv) addrDiv.innerText = (order.address1 || "") + (order.address2 ? ", " + order.address2 : "");

  // Optional: If order items are provided in the payload, show them
  const itemsContainer = document.getElementById("modalOrderItemsContainer");
  const itemsBody = document.getElementById("modalOrderItemsBody");
  
  if (order.items && order.items.length > 0) {
    let itemsHtml = "";
    order.items.forEach(item => {
      itemsHtml += `
        <tr>
          <td>${item.product_name}</td>
          <td class="text-center">${item.quantity}</td>
          <td class="text-end">₹${Number(item.price).toLocaleString("en-IN")}</td>
          <td class="text-end fw-bold">₹${(Number(item.price) * parseInt(item.quantity)).toLocaleString("en-IN")}</td>
        </tr>
      `;
    });
    itemsBody.innerHTML = itemsHtml;
    itemsContainer.classList.remove("d-none");
  } else {
    itemsContainer.classList.add("d-none");
  }

  // Show Modal
  const orderModal = new bootstrap.Modal(document.getElementById("orderModal"));
  orderModal.show();
}

/**
 * Update order details inside the modal
 * Uses update_order.php
 */
async function updateOrderDetails() {
  const orderIdText = document.getElementById("modalOrderId").innerText.replace('#', '').trim();
  const newStatus = document.getElementById("modalOrderStatusSelect").value;
  const address1 = document.getElementById("modalOrderAddress1")?.value || "";
  const address2 = document.getElementById("modalOrderAddress2")?.value || "";

  if (!orderIdText) {
    showToast("❌ No order selected", "error");
    return;
  }

  const btn = document.getElementById('updateOrderBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Updating...'; }

  try {
    const formData = new FormData();
    formData.append("order_id", orderIdText);
    formData.append("status", newStatus);
    formData.append("address1", address1);
    formData.append("address2", address2);

    // Call unified update_order.php
    const response = await apiFetch(`${API_BASE}/update_order.php`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (data.success) {
      showToast("✅ Order updated successfully!", "success");
      // If the new status is Delivered, decrement stock for ordered items
      if (newStatus && newStatus.toLowerCase() === "delivered") {
        await decrementStockForOrder(orderIdText);
      }
      loadOrders();
      const modal = bootstrap.Modal.getInstance(document.getElementById("orderModal"));
      if (modal) modal.hide();
    } else {
      showToast("❌ " + (data.message || "Failed to update order"), "error");
    }
  } catch (error) {
    console.error("❌ Failed to update order:", error);
    showToast("❌ Failed to update order. Check API connectivity.", "error");
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save me-2"></i>Update Order'; }
  }
}
window.updateOrderDetails = updateOrderDetails;

/**
 * Delete an order
 * Uses unified place_order.php with action=delete
 */
async function deleteOrder(orderId) {
  showPopup(
    "Delete Order",
    `Are you sure you want to delete Order #${orderId}? This will also remove all order items. This action cannot be undone.`,
    "warning",
    async () => {
      try {
        const formData = new FormData();
        formData.append("order_id", orderId);

        const response = await apiFetch(`${API_BASE}/delete_order.php`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (data.success) {
          showToast("✅ Order #" + orderId + " deleted successfully!", "success");
          loadOrders();
        } else {
          showToast("❌ " + (data.message || "Failed to delete order"), "error");
        }
      } catch (error) {
        console.error("❌ Failed to delete order:", error);
        showToast("❌ Failed to delete order. Check API connectivity.", "error");
      }
    }
  );
}

/**
 * Delete blog
 */
async function deleteBlog(blogId) {
  showPopup(
    "Delete Blog",
    "Are you sure you want to delete this blog post? This action cannot be undone.",
    "warning",
    async () => {
      try {
        const formData = new FormData();
        formData.append("delete", "1");
        formData.append("id", blogId);

        const response = await fetch(`${API_BASE}/add_blog.php`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (data.success) {
          showToast("✅ Blog deleted successfully!", "success");
          loadBlogs();
        } else {
          showToast("❌ " + data.message, "error");
        }
      } catch (error) {
        console.error("❌ Failed to delete blog:", error);
        showToast("❌ Failed to delete blog", "error");
      }
    }
  );
}

/**
 * Get order status badge color
 */
function getOrderStatusBadge(status) {
  switch (status.toLowerCase()) {
    case "pending":
      return "warning";
    case "confirmed":
      return "info";
    case "shipped":
      return "primary";
    case "delivered":
      return "success";
    case "cancelled":
      return "danger";
    default:
      return "secondary";
  }
}

/**
 * Show loading state
 */
function showLoading(sectionId) {
  const section = document.getElementById(sectionId);
  if (section) {
    const loadingDiv = document.createElement("div");
    loadingDiv.id = `${sectionId}-loading`;
    loadingDiv.className = "text-center p-4";
    loadingDiv.innerHTML = `
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-2">Loading...</p>
        `;
    section.appendChild(loadingDiv);
  }
}

/**
 * Hide loading state
 */
function hideLoading(sectionId) {
  const loadingDiv = document.getElementById(`${sectionId}-loading`);
  if (loadingDiv) {
    loadingDiv.remove();
  }
}

// createProductGallery moved to admin/js/product/utils.js

/**
 * Open image modal
 */
function openImageModal(productId, startIndex = 0) {
  const product = products.find((p) => p.id == productId);
  if (!product || !product.images || product.images.length === 0) {
    showToast("❌ No images found for this product", "error");
    return;
  }

  const modal = document.getElementById("imageModal");
  const modalImg = document.getElementById("imageModalImg");
  const modalCounter = document.getElementById("imageModalCounter");
  const prevBtn = document.getElementById("imageModalPrev");
  const nextBtn = document.getElementById("imageModalNext");

  let currentIndex = startIndex;
  const totalImages = product.images.length;

  function updateModal() {
    const imageUrl = `https://indiantribe.brandmindz.com/routes/uploads/products/${product.images[currentIndex]}`;
    modalImg.src = imageUrl;
    modalImg.alt = `Product Image ${currentIndex + 1}`;
    modalCounter.textContent = `${currentIndex + 1} / ${totalImages}`;

    // Show/hide navigation buttons
    prevBtn.style.display = totalImages > 1 ? "flex" : "none";
    nextBtn.style.display = totalImages > 1 ? "flex" : "none";
  }

  // Navigation functions
  function showPrev() {
    currentIndex = currentIndex > 0 ? currentIndex - 1 : totalImages - 1;
    updateModal();
  }

  function showNext() {
    currentIndex = currentIndex < totalImages - 1 ? currentIndex + 1 : 0;
    updateModal();
  }

  // Event listeners
  prevBtn.onclick = showPrev;
  nextBtn.onclick = showNext;

  // Keyboard navigation
  const handleKeydown = (e) => {
    if (e.key === "ArrowLeft") showPrev();
    if (e.key === "ArrowRight") showNext();
    if (e.key === "Escape") closeImageModal();
  };

  document.addEventListener("keydown", handleKeydown);

  // Close modal
  const closeModal = () => {
    modal.classList.remove("show");
    document.removeEventListener("keydown", handleKeydown);
  };

  document.getElementById("imageModalClose").onclick = closeModal;
  modal.onclick = (e) => {
    if (e.target === modal) closeModal();
  };

  // Initialize and show modal
  updateModal();
  modal.classList.add("show");
}

/**
 * Close image modal
 */
function closeImageModal() {
  const modal = document.getElementById("imageModal");
  modal.classList.remove("show");
}

/**
 * Show popup modal
 */
function showPopup(title, message, type = "info", callback = null) {
  const modal = document.getElementById("popupModal");
  const titleEl = document.getElementById("popupTitle");
  const messageEl = document.getElementById("popupMessage");
  const iconEl = document.getElementById("popupIcon");
  const okBtn = document.getElementById("popupOk");
  const closeBtn = document.getElementById("popupClose");

  titleEl.textContent = title;
  messageEl.textContent = message;

  const iconMap = {
    success: "fas fa-check-circle",
    error: "fas fa-exclamation-circle",
    warning: "fas fa-exclamation-triangle",
    info: "fas fa-info-circle",
  };

  iconEl.className = `popup-icon ${type}`;
  iconEl.innerHTML = `<i class="${iconMap[type] || iconMap.info}"></i>`;

  modal.classList.add("show");

  // REMOVE old handlers (IMPORTANT FIX)
  okBtn.onclick = null;
  closeBtn.onclick = null;
  modal.onclick = null;

  // OK → run callback
  okBtn.onclick = () => {
    modal.classList.remove("show");
    if (callback) callback();
  };

  // CLOSE → just close, not callback
  const closeOnly = () => {
    modal.classList.remove("show");
  };

  closeBtn.onclick = closeOnly;

  // Backdrop click
  modal.onclick = (e) => {
    if (e.target === modal) closeOnly();
  };

  // Escape key
  const handleEscape = (e) => {
    if (e.key === "Escape") {
      closeOnly();
      document.removeEventListener("keydown", handleEscape);
    }
  };
  document.addEventListener("keydown", handleEscape);
}


/**
 * Show toast notification
 */
function showToast(message, type = "info") {
  // Create toast container if it doesn't exist
  let toastContainer = document.getElementById("toastContainer");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "toastContainer";
    toastContainer.className = "toast-container position-fixed top-0 end-0 p-3";

    
    toastContainer.style.zIndex = "12000";

    document.body.appendChild(toastContainer);
  } else {
    // Always ensure correct z-index
    toastContainer.style.zIndex = "12000";
  }

  // Create toast
  const toastId = "toast-" + Date.now();
  const toast = document.createElement("div");
  toast.id = toastId;
  toast.className = `toast align-items-center text-white bg-${
    type === "error"
      ? "danger"
      : type === "success"
      ? "success"
      : type === "warning"
      ? "warning"
      : "info"
  } border-0 shadow-lg`;
  toast.setAttribute("role", "alert");
  toast.setAttribute("aria-live", "assertive");
  toast.setAttribute("aria-atomic", "true");

  toast.innerHTML = `
      <div class="d-flex">
          <div class="toast-body">
              ${message}
          </div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
  `;

  toastContainer.appendChild(toast);

  // Show toast
  const bsToast = new bootstrap.Toast(toast);
  bsToast.show();

  // Remove toast after hidden
  toast.addEventListener("hidden.bs.toast", () => {
    toast.remove();
  });
}



// handleProductSave and handleProductCancel moved to admin/js/product/edit.js


// Price variation functions moved to admin/js/product/utils.js

// Image upload functions moved to admin/js/product/utils.js


// loadPriceVariations moved to admin/js/product/utils.js





// enquiry

/**
 * Setup forms (Restored)
 */
// Duplicate setupForms removed


/**
 * Set button loading state
 * @param {string|HTMLElement} btn - Button ID or element
 * @param {boolean} isLoading - Loading state
 * @param {string} loadingText - Text to show while loading (default: "Loading...")
 */
function setButtonLoading(btn, isLoading, loadingText = "Loading...") {
    const button = typeof btn === 'string' ? document.getElementById(btn) : btn;
    if (!button) return;

    if (isLoading) {
        // Store original text if not already stored
        if (!button.dataset.originalText) {
            button.dataset.originalText = button.innerHTML;
        }
        button.disabled = true;
        button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${loadingText}`;
    } else {
        button.disabled = false;
        if (button.dataset.originalText) {
            button.innerHTML = button.dataset.originalText;
        }
    }
}
window.setButtonLoading = setButtonLoading;
