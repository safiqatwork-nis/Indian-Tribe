// API endpoints
const GET_API = "https://indiantribe.brandmindz.com/routes/auth/shop/get_my_account.php";
const UPDATE_API = "https://indiantribe.brandmindz.com/routes/auth/shop/update_my_account.php";
const IMAGE_API = "https://indiantribe.brandmindz.com/routes/auth/shop/upload_profile_image.php";
const ORDER_API = "https://indiantribe.brandmindz.com/routes/auth/shop/get_user_orders.php";

console.log("JS loaded");

// User context
const userId = localStorage.getItem("user_id");
if (!userId) {
  window.location.href = "login.html";
}

/** Helper: Resolve image paths */
function resolveImagePath(path) {
  const PLACEHOLDER = "assets/images/placeholder.png";
  const BASE_URL = "https://indiantribe.brandmindz.com/";
  if (!path || typeof path !== "string") return PLACEHOLDER;
  if (path.startsWith("http")) {
    return path.replace("indiantribedemo.brandmindz.com", "indiantribe.brandmindz.com");
  }
  path = path.replace(/^\/+/, "");
  if (path.includes("routes/uploads/")) {
    return BASE_URL + path.substring(path.indexOf("routes/uploads/"));
  }
  if (path.startsWith("uploads/")) {
    return BASE_URL + "routes/" + path;
  }
  return BASE_URL + "routes/uploads/products/" + path;
}

/** Safe helpers **/
function getOrderStatusClass(status) {
  if (!status) return "bg-yellow";
  const s = status.toString().toLowerCase();
  if (["confirmed", "completed", "placed"].includes(s)) return "bg-success";
  if (["cancelled", "failed"].includes(s)) return "bg-red";
  return "bg-yellow"; // pending / processing / default
}

function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toFixed(2)}`;
}

function escapeHTML(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/** Load profile data **/
async function loadMyAccount() {
  try {
    const res = await fetch(`${GET_API}?user_id=${userId}`);
    const data = await res.json();
    if (!data.success) return;
    const u = data.user;
    if (document.getElementById("userName")) document.getElementById("userName").innerText = u.name;
    if (document.getElementById("userEmail")) document.getElementById("userEmail").innerText = u.email;
    if (document.getElementById("firstName")) document.getElementById("firstName").value = u.name.split(" ")[0] || "";
    if (document.getElementById("lastName")) document.getElementById("lastName").value = u.name.split(" ")[1] || "";
    if (document.getElementById("phoneNumber")) document.getElementById("phoneNumber").value = u.phone;
    if (document.getElementById("email")) document.getElementById("email").value = u.email;
    if (document.getElementById("gender")) document.getElementById("gender").value = u.gender || "default";
    if (document.getElementById("birth")) document.getElementById("birth").value = u.dob || "";
    if (u.profile_image) {
      const avatar = document.getElementById("profileAvatar");
      if (avatar) {
        const imgUrl = resolveImagePath(u.profile_image);
        avatar.onload = () => console.log("Profile image loaded successfully");
        avatar.onerror = (e) => {
          console.error("Profile image FAILED to load. URL:", imgUrl, "Error event:", e);
          avatar.src = "assets/images/avatar/1.png";
        };
        avatar.src = imgUrl + (imgUrl.includes("?") ? "&" : "?") + "t=" + new Date().getTime();
      }
    }
  } catch (err) {
    console.error("Error loading account details:", err);
  }
}

/** Profile update **/
async function updateProfile(e) {
  e.preventDefault();
  const payload = {
    user_id: userId,
    name: `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}`,
    phone: document.getElementById('phoneNumber').value,
    email: document.getElementById('email').value,
    gender: document.getElementById('gender').value,
    dob: document.getElementById('birth').value,
  };
  try {
    const res = await fetch(UPDATE_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    alert(data.message);
    loadMyAccount();
  } catch (err) {
    console.error("Error updating profile:", err);
    alert("An error occurred while updating the profile.");
  }
}

/** Address handling **/
const el = (id) => document.getElementById(id);

async function loadMyAddress() {
  try {
    const res = await fetch(`${GET_API}?user_id=${userId}`);
    const data = await res.json();
    if (!data.success || !data.user) return;
    const u = data.user;
    if (el("billingFirstName")) el("billingFirstName").value = u.name || "";
    if (el("billingPhone")) el("billingPhone").value = u.phone || "";
    if (el("billingEmail")) el("billingEmail").value = u.email || "";
    if (el("billingAddress1")) el("billingAddress1").value = u.address_line1 || "";
    if (el("billingAddress2")) el("billingAddress2").value = u.address_line2 || "";
    if (el("billingCity")) el("billingCity").value = u.city || "";
    if (el("billingState")) el("billingState").value = u.state || "";
    if (el("billingZip")) el("billingZip").value = u.pincode || "";
  } catch (err) {
    console.error("Address load error:", err);
  }
}

async function saveAddress(e) {
  e.preventDefault();
  const payload = {
    user_id: userId,
    name: el("billingFirstName")?.value || "",
    phone: el("billingPhone")?.value || "",
    email: el("billingEmail")?.value || "",
    address_line1: el("billingAddress1")?.value || "",
    address_line2: el("billingAddress2")?.value || "",
    city: el("billingCity")?.value || "",
    state: el("billingState")?.value || "",
    pincode: el("billingZip")?.value || "",
  };
  try {
    const res = await fetch(UPDATE_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    alert(data.message || "Address updated");
    loadMyAccount();
    loadMyAddress();
  } catch (err) {
    console.error("Address update error:", err);
    alert("Failed to update address");
  }
}

/** Orders loading and rendering **/
async function loadOrders() {
  try {
    const res = await fetch(`${ORDER_API}?user_id=${userId}`);
    const data = await res.json();
    if (!data.success || !data.orders) return;

    // Compute counts for dashboard summary
    let processingCount = 0;
    let cancelledCount = 0;
    const totalCount = data.orders.length;

    data.orders.forEach(order => {
      const statusLower = (order.order_status || '').toLowerCase();
      if (statusLower === 'pending' || statusLower === 'confirmed' || statusLower === 'placed' || statusLower === 'processing') {
        processingCount++;
      } else if (statusLower === 'cancelled' || statusLower === 'failed') {
        cancelledCount++;
      }
    });

    if (document.getElementById("countProcessing")) document.getElementById("countProcessing").innerText = processingCount;
    if (document.getElementById("countCancelled")) document.getElementById("countCancelled").innerText = cancelledCount;
    if (document.getElementById("countTotal")) document.getElementById("countTotal").innerText = totalCount;

    // Order History tab rendering
    const historyContainer = document.querySelector('.filter-item[data-item="orders"]');
    if (historyContainer) {
      historyContainer.innerHTML = `
        <h6 class="heading6 mb-5">Your Orders</h6>
        <div class="order_list space-y-5"></div>
      `;
      const orderList = historyContainer.querySelector('.order_list');
      if (data.orders.length === 0) {
        orderList.innerHTML = `<div class="text-center text-secondary py-10">No orders found</div>`;
      } else {
        data.orders.forEach(order => {
          let itemsHtml = '';
          if (order.order_items && order.order_items.length > 0) {
            itemsHtml = '<div class="mt-3 border-t border-gray-100 pt-3 space-y-3">';
            order.order_items.forEach(item => {
              const itemImg = resolveImagePath(item.image);
              itemsHtml += `
                <div class="flex items-center gap-3">
                  <img src="${itemImg}" alt="${escapeHTML(item.product_name)}" class="w-12 h-12 object-cover rounded" />
                  <div class="flex-1">
                    <div class="text-sm font-semibold">${escapeHTML(item.product_name)}</div>
                    <div class="text-xs text-secondary">${item.quantity} x ${formatCurrency(item.price)}</div>
                  </div>
                </div>`;
            });
            itemsHtml += '</div>';
          }
          const statusClass = getOrderStatusClass(order.order_status);
          const orderStatus = order.order_status || 'Pending';
          orderList.insertAdjacentHTML('beforeend', `
            <div class="order_item border border-line rounded-lg box-shadow-xs p-5 mb-5 bg-white">
              <div class="flex justify-between items-center pb-3 border-b border-line">
                <div>
                  <strong>Order ID:</strong> #${order.order_id}
                  <div class="text-xs text-secondary mt-1">Date: ${order.created_at}</div>
                </div>
                <div class="flex gap-2">
                  <span class="px-3 py-1 rounded-full text-xs font-semibold text-white capitalize ${statusClass}">
                    ${orderStatus}
                  </span>
                </div>
              </div>
              <div class="pt-3">
                <div class="font-semibold text-sm text-secondary">Merchant Txn: ${order.merchant_order_id || '-'}</div>
                ${itemsHtml}
                <div class="mt-4 flex justify-between items-center font-bold border-t border-gray-100 pt-3">
                  <span>Total Amount</span>
                  <span>${formatCurrency(order.total_amount)}</span>
                </div>
              </div>
            </div>`);
        });
      }
    }

    // Recent Orders table rendering (dashboard view)
    const tbody = document.querySelector('.recent_order tbody');
    if (tbody) {
      tbody.innerHTML = '';
      data.orders.slice(0, 5).forEach(order => {
        const itemsStr = order.order_items ? order.order_items.map(i => escapeHTML(i.product_name)).join(', ') : 'Products';
        const itemsCount = order.order_items ? order.order_items.reduce((acc, i) => acc + i.quantity, 0) : 0;
        const statusClass = getOrderStatusClass(order.order_status);
        const orderStatus = order.order_status || 'Pending';
        tbody.insertAdjacentHTML('beforeend', `
          <tr class="item border-b border-line">
            <th class="py-3 text-left"><strong>#${order.order_id}</strong></th>
            <td class="py-3"><div>
              <strong class="text-button max-w-[200px] truncate block">${itemsStr}</strong>
              <div class="caption1 text-secondary">${itemsCount} item(s)</div>
            </div></td>
            <td class="py-3 font-semibold">${formatCurrency(order.total_amount)}</td>
            <td class="py-3 text-right">
              <span class="px-3 py-1 rounded-full text-xs font-semibold text-white capitalize ${statusClass}">
                ${orderStatus}
              </span>
            </td>
          </tr>`);
      });
    }
  } catch (err) {
    console.error("Error loading orders:", err);
  }
}

/** Tab switching **/
function initTabs() {
  const sidebarLinks = document.querySelectorAll('.category-item[data-item]');
  const contentSections = document.querySelectorAll('.filter-item');
  const hideAll = () => {
    contentSections.forEach(section => {
      section.classList.remove('active');
      section.style.display = 'none';
    });
    sidebarLinks.forEach(link => {
      link.classList.remove('bg-white', 'shadow-sm', 'active');
    });
  };
  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetName = link.getAttribute('data-item');
      hideAll();
      link.classList.add('bg-white', 'shadow-sm', 'active');
      const targetSection = document.querySelector(`.filter-item[data-item="${targetName}"]`);
      if (targetSection) {
        targetSection.classList.add('active');
        targetSection.style.display = 'block';
      }
    });
  });
  contentSections.forEach(section => {
    if (section.classList.contains('active') || getComputedStyle(section).display !== 'none') {
      section.style.display = 'block';
    } else {
      section.style.display = 'none';
    }
  });
}

/** Unified DOMContentLoaded listener **/
document.addEventListener('DOMContentLoaded', () => {
  // Load data
  loadMyAccount();
  loadOrders();
  initTabs();

  // Profile Save
  const saveProfileBtn = document.getElementById('saveProfileBtn');
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', updateProfile);
  }

  // Address Save
  const saveAddressBtn = document.getElementById("saveAddressBtn");
  if (saveAddressBtn) {
    saveAddressBtn.addEventListener("click", saveAddress);
  }

  // Load address when clicking address tab
  document.querySelectorAll(".category-item[data-item='address']").forEach(btn => {
    btn.addEventListener("click", () => {
      setTimeout(loadMyAddress, 100);
    });
  });

  // Logout
  const logoutBtnAccount = document.getElementById("logoutBtnAccount");
  if (logoutBtnAccount) {
    logoutBtnAccount.addEventListener("click", (e) => {
      e.preventDefault();
      if (!confirm("Are you sure you want to log out?")) return;
      ["user_id", "user_name", "user_email", "user_role", "user", "admin", "shop_id"].forEach(k => localStorage.removeItem(k));
      window.location.href = "login.html";
    });
  }

  // Image upload
  const uploadImageInput = document.getElementById("uploadImage");
  if (uploadImageInput) {
    uploadImageInput.addEventListener("change", async function () {
      if (!this.files || !this.files[0]) return;
      const formData = new FormData();
      formData.append("image", this.files[0]);
      formData.append("user_id", userId);
      try {
        const res = await fetch(IMAGE_API, { method: "POST", body: formData });
        const data = await res.json();
        if (data.success) {
          const avatar = document.getElementById("profileAvatar");
          if (avatar && data.profile_image) {
            const imgUrl = resolveImagePath(data.profile_image);
            avatar.src = imgUrl + (imgUrl.includes('?') ? '&' : '?') + 't=' + new Date().getTime();
          }
          alert("Profile image updated successfully!");
        } else {
          alert(data.message || "Upload failed");
        }
      } catch (err) {
        console.error("Upload error:", err);
        alert("Upload error");
      }
    });
  }
});
