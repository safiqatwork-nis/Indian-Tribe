const GET_API = "https://indiantribe.brandmindz.com/routes/auth/shop/get_my_account.php";
const UPDATE_API = "https://indiantribe.brandmindz.com/routes/auth/shop/update_my_account.php";
const IMAGE_API = "https://indiantribe.brandmindz.com/routes/auth/shop/upload_profile_image.php";
console.log("JS loaded");

const userId = localStorage.getItem("user_id");

if (!userId) {
  window.location.href = "login.html";
}
function resolveImagePath(path) {
    const PLACEHOLDER = "assets/images/placeholder.png";
    const BASE_URL = "https://indiantribe.brandmindz.com/";

    if (!path || typeof path !== "string") return PLACEHOLDER;

    // Absolute URL
    if (path.startsWith("http")) {
        return path.replace("indiantribedemo.brandmindz.com", "indiantribe.brandmindz.com");
    }

    // Remove leading slash
    path = path.replace(/^\/+/, "");

    // If it contains routes/uploads
    if (path.includes("routes/uploads/")) {
        return BASE_URL + path.substring(path.indexOf("routes/uploads/"));
    }

    // uploads/products/xxx.png or similar
    if (path.startsWith("uploads/")) {
        return BASE_URL + "routes/" + path;
    }

    // fallback for other paths
    return BASE_URL + "routes/uploads/products/" + path;
}
function renderRecentOrders(orders) {
    const tbody = document.querySelector(".recent_order tbody");
    if (!tbody) return;

    tbody.innerHTML = "";

    orders.slice(0, 5).forEach(order => {
        tbody.insertAdjacentHTML("beforeend", `
          <tr class="item border-b border-line">
            <th class="py-3 text-left">
              <strong>#${order.id}</strong>
            </th>

            <td class="py-3">
              <div>
                <strong class="text-button">${order.display_name}</strong>
                <div class="caption1 text-secondary">
                  ${order.total_items} item(s)
                </div>
              </div>
            </td>

            <td class="py-3 font-semibold">₹${order.total_amount}</td>

            <td class="py-3 text-right">
             <span class="px-4 py-1.5 rounded-full caption1 font-semibold text-white capitalize
  ${order.status === 'completed' ? 'bg-success'
    : order.status === 'cancelled' ? 'bg-red'
    : 'bg-yellow'}">
  ${order.status}
</span>
            </td>
          </tr>
        `);
    });
}



/* ---------- LOAD ACCOUNT ---------- */
async function loadMyAccount() {
  const res = await fetch(
    `https://indiantribe.brandmindz.com/routes/auth/shop/get_my_account.php?user_id=${userId}`
  );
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

        console.log("Resolved profile image:", imgUrl);

        avatar.onload = () => console.log("Profile image loaded successfully");
        avatar.onerror = (e) => {
            console.error("Profile image FAILED to load. URL:", imgUrl, "Error event:", e);
            console.warn("Using placeholder due to error.");
            avatar.src = "assets/images/avatar/1.png";
        };

        avatar.src = imgUrl + (imgUrl.includes('?') ? '&' : '?') + 't=' + new Date().getTime();
    }
}


}

/* ---------- UPDATE ACCOUNT ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const saveBtn = document.getElementById("saveProfileBtn");

  if (!saveBtn) return;

  saveBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    const payload = {
      user_id: userId,
      name:
        document.getElementById("firstName").value +
        " " +
        document.getElementById("lastName").value,
      phone: document.getElementById("phoneNumber").value,
      email: document.getElementById("email").value,
      gender: document.getElementById("gender").value,
      dob: document.getElementById("birth").value
    };

    const res = await fetch(UPDATE_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    alert(data.message);
  });
});

/* =====================================================
   LOGOUT LOGIC
===================================================== */
document.addEventListener("DOMContentLoaded", () => {
    const logoutBtnAccount = document.getElementById("logoutBtnAccount");
    if (logoutBtnAccount) {
        logoutBtnAccount.addEventListener("click", (e) => {
            e.preventDefault(); // Prevent default link behavior
            
            const confirmLogout = confirm("Are you sure you want to log out?");
            if (!confirmLogout) return;
            
            // Clear all relevant user data from localStorage
            localStorage.removeItem("user_id");
            localStorage.removeItem("user_name");
            localStorage.removeItem("user_email");
            localStorage.removeItem("user_role");
            localStorage.removeItem("user");
            localStorage.removeItem("admin");
            localStorage.removeItem("shop_id");
            
            // Redirect to login page
            window.location.href = "login.html";
        });
    }
});// Save Profile Handler
const saveProfileBtn = document.querySelector("#saveProfileBtn"); // Using the ID I saw in the HTML or class logic
// The inline script used .button-main but there are many buttons with that class. 
// I should target the specific button in the form.
// In the viewed HTML, the button inside the form didn't have a unique ID initially but I saw `id="saveProfileBtn"` in the file I read?
// Wait, looking at the previous `view_file` output (lines 1379), it has `id="saveProfileBtn"`. Good.

if (saveProfileBtn) {
    saveProfileBtn.addEventListener("click", async (e) => {
        e.preventDefault();

        const firstName = document.querySelector("#firstName").value;
        const lastName = document.querySelector("#lastName").value;
        const phone = document.querySelector("#phoneNumber").value;
        const email = document.querySelector("#email").value;
        const gender = document.querySelector("#gender").value;
        const dob = document.querySelector("#birth").value;

        const payload = {
            name: firstName + " " + lastName,
            phone: phone,
            email: email,
            gender: gender,
            dob: dob
        };

        try {
            const res = await fetch(UPDATE_API, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            alert(data.message);
            
            // Reload data to ensure UI matches server state
            loadMyAccount();

        } catch (error) {
            console.error("Error updating profile:", error);
            alert("An error occurred while updating the profile.");
        }
    });
} else {
    // Fallback if ID is missing (based on inline script logic targeting class)
    // But specific ID is safer.
}


// Image Upload Handler
const uploadImageInput = document.querySelector("#uploadImage");

if (uploadImageInput) {
  uploadImageInput.addEventListener("change", async function () {
    if (!this.files || !this.files[0]) return;

    const formData = new FormData();
    formData.append("image", this.files[0]);
    formData.append("user_id", userId); // ✅ REQUIRED

    try {
      const res = await fetch(IMAGE_API, {
        method: "POST",
        body: formData
      });

      const data = await res.json();
      console.log("UPLOAD RESPONSE:", data);

      if (data.success) {
        const avatar = document.getElementById("profileAvatar");
        if (avatar && data.profile_image) {
            const imgUrl = resolveImagePath(data.profile_image);
            avatar.src = imgUrl + (imgUrl.includes('?') ? '&' : '?') + 't=' + new Date().getTime();
        }
        // document.querySelector(".upload_img").src = data.profile_image; // Removed unsafe selector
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




if (!userId) {
    window.location.href = "login.html";
}

const ORDER_API =
  "https://indiantribe.brandmindz.com/routes/auth/shop/get_user_orders.php";

/* ================= LOAD ORDERS ================= */
async function loadOrders() {
  const res = await fetch(`${ORDER_API}?user_id=${userId}`);
  const data = await res.json();

  console.log("ORDERS API RESPONSE:", data);

  if (!data.success || !data.orders) return;

  // Compute counts for dashboard summary
  let processingCount = 0;
  let cancelledCount = 0;
  let totalCount = data.orders.length;

  data.orders.forEach(order => {
      const statusLower = (order.order_status || '').toLowerCase();
      if (statusLower === 'pending' || statusLower === 'confirmed') {
          processingCount++;
      } else if (statusLower === 'cancelled') {
          cancelledCount++;
      }
  });

  document.getElementById("countProcessing").innerText = processingCount;
  document.getElementById("countCancelled").innerText = cancelledCount;
  document.getElementById("countTotal").innerText = totalCount;

  // HISTORY ORDERS – ORDER WISE VIEW
  const historyContainer = document.querySelector('.filter-item[data-item="orders"]');

  if (historyContainer) {
      historyContainer.innerHTML = `
          <h6 class="heading6 mb-5">Your Orders</h6>
          <div class="order_list space-y-5"></div>
      `;

      const orderList = historyContainer.querySelector(".order_list");

      if (data.orders.length === 0) {
          orderList.innerHTML = `
            <div class="text-center text-secondary py-10">
              No orders found
            </div>`;
      } else {
        data.orders.forEach(order => {
          // Render item details HTML
          let itemsHtml = '';
          if (order.order_items && order.order_items.length > 0) {
              itemsHtml = '<div class="mt-3 border-t border-gray-100 pt-3 space-y-3">';
              order.order_items.forEach(item => {
                  const itemImg = resolveImagePath(item.image);
                  itemsHtml += `
                      <div class="flex items-center gap-3">
                          <img src="${itemImg}" alt="${item.product_name}" class="w-12 h-12 object-cover rounded" />
                          <div class="flex-1">
                              <div class="text-sm font-semibold">${item.product_name}</div>
                              <div class="text-xs text-secondary">${item.quantity} x ₹${parseFloat(item.price).toFixed(2)}</div>
                          </div>
                      </div>
                  `;
              });
              itemsHtml += '</div>';
          }

          const orderStatus = order.order_status || 'Pending';
          const paymentStatus = order.payment_status || 'PENDING';

          orderList.insertAdjacentHTML("beforeend", `
            <div class="order_item border border-line rounded-lg box-shadow-xs p-5 mb-5 bg-white">
              <div class="flex justify-between items-center pb-3 border-b border-line">
                <div>
                  <strong>Order ID:</strong> #${order.order_id}
                  <div class="text-xs text-secondary mt-1">Date: ${order.created_at}</div>
                </div>
                <div class="flex gap-2">
                   <span class="px-3 py-1 rounded-full text-xs font-semibold text-white capitalize
                      ${orderStatus.toLowerCase() === 'confirmed' || orderStatus.toLowerCase() === 'completed' ? 'bg-green-600'
                        : orderStatus.toLowerCase() === 'cancelled' || orderStatus.toLowerCase() === 'failed' ? 'bg-red-600'
                        : 'bg-yellow-500'}">
                      Order: ${orderStatus}
                   </span>
                   <span class="px-3 py-1 rounded-full text-xs font-semibold text-white capitalize
                      ${paymentStatus.toLowerCase() === 'completed' ? 'bg-green-600'
                        : paymentStatus.toLowerCase() === 'failed' ? 'bg-red-600'
                        : 'bg-yellow-500'}">
                      Payment: ${paymentStatus}
                   </span>
                </div>
              </div>
        
              <div class="pt-3">
                <div class="font-semibold text-sm text-secondary">
                  Merchant Txn: ${order.merchant_order_id || '-'}
                </div>
                ${itemsHtml}
                <div class="mt-4 flex justify-between items-center font-bold border-t border-gray-100 pt-3">
                  <span>Total Amount</span>
                  <span>₹${parseFloat(order.total_amount).toFixed(2)}</span>
                </div>
              </div>
            </div>
          `);
        });
      }
  }

  // Render recent orders in table (dashboard view)
  const tbody = document.querySelector(".recent_order tbody");
  if (tbody) {
      tbody.innerHTML = "";
      data.orders.slice(0, 5).forEach(order => {
          const itemsStr = order.order_items ? order.order_items.map(i => i.product_name).join(', ') : 'Products';
          const itemsCount = order.order_items ? order.order_items.reduce((acc, i) => acc + i.quantity, 0) : 0;
          tbody.insertAdjacentHTML("beforeend", `
            <tr class="item border-b border-line">
              <th class="py-3 text-left">
                <strong>#${order.order_id}</strong>
              </th>
              <td class="py-3">
                <div>
                  <strong class="text-button max-w-[200px] truncate block">${itemsStr}</strong>
                  <div class="caption1 text-secondary">${itemsCount} item(s)</div>
                </div>
              </td>
              <td class="py-3 font-semibold">₹${parseFloat(order.total_amount).toFixed(2)}</td>
              <td class="py-3 text-right">
                <span class="px-3 py-1 rounded-full text-xs font-semibold text-white capitalize
                   ${(order.order_status || '').toLowerCase() === 'confirmed' || (order.order_status || '').toLowerCase() === 'completed' ? 'bg-green-600'
                     : (order.order_status || '').toLowerCase() === 'cancelled' || (order.order_status || '').toLowerCase() === 'failed' ? 'bg-red-600'
                     : 'bg-yellow-500'}">
                   ${order.order_status || 'Pending'}
                </span>
              </td>
            </tr>
          `);
      });
  }
}


// Initial Call
// Check if DOM is already loaded
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadOrders);
} else {
    loadOrders();
}


// Tab Switching
function initTabs() {
    const sidebarLinks = document.querySelectorAll(".category-item[data-item]");
    const contentSections = document.querySelectorAll(".filter-item");

    // Helper to hide all
    const hideAll = () => {
        contentSections.forEach(section => {
            section.classList.remove("active");
            section.style.display = "none"; 
        });
        sidebarLinks.forEach(link => {
             link.classList.remove("bg-white", "shadow-sm"); // Visual active state
        });
    }

    sidebarLinks.forEach(link => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const targetName = link.getAttribute("data-item");

            // Hide all first
            hideAll();

            // Active State for Link
            link.classList.add("bg-white", "shadow-sm");

            // Show Target
            const targetSection = document.querySelector(`.filter-item[data-item="${targetName}"]`);
            if (targetSection) {
                targetSection.classList.add("active");
                targetSection.style.display = "block";
            }
        });
    });
    
    // Initial State: Ensure Dashboard is shown if nothing else is active?
    // Actually, HTML has 'active' on dashboard. We just need to make sure we respect it or init correctly.
    // The CSS might handle .active { display: block }, but let's force check active ones.
    contentSections.forEach(section => {
        if(getComputedStyle(section).display !== 'none' || section.classList.contains('active')) {
             section.style.display = 'block';
        } else {
            section.style.display = 'none';
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
  if(typeof loadMyAccount === 'function') loadMyAccount();
  if(typeof loadOrders === 'function') loadOrders();
  initTabs();
});

/* =====================================================
   MY ADDRESS TAB – GET & UPDATE (SAFE ADDITION)
===================================================== */


document.addEventListener("DOMContentLoaded", () => {

  const el = (id) => document.getElementById(id);
  const userId = localStorage.getItem("user_id");
  if (!userId) return;

  /* ---------- LOAD ADDRESS DATA ---------- */
  async function loadMyAddress() {
    try {
      const res = await fetch(`${GET_API}?user_id=${userId}`);
      const data = await res.json();

      if (!data.success || !data.user) return;

      const u = data.user;

      // User fields
      if (el("billingFirstName")) el("billingFirstName").value = u.name || "";
      if (el("billingPhone")) el("billingPhone").value = u.phone || "";
      if (el("billingEmail")) el("billingEmail").value = u.email || "";

      // Address fields (FROM USERS TABLE)
      if (el("billingAddress1")) el("billingAddress1").value = u.address_line1 || "";
      if (el("billingAddress2")) el("billingAddress2").value = u.address_line2 || "";
      if (el("billingCity")) el("billingCity").value = u.city || "";
      if (el("billingState")) el("billingState").value = u.state || "";
      if (el("billingZip")) el("billingZip").value = u.pincode || "";

    } catch (err) {
      console.error("Address load error:", err);
    }
  }

  /* ---------- UPDATE ADDRESS DATA ---------- */
  const saveAddressBtn = el("saveAddressBtn");

  if (saveAddressBtn) {
    saveAddressBtn.addEventListener("click", async (e) => {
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
        pincode: el("billingZip")?.value || ""
      };

      try {
        const res = await fetch(UPDATE_API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        alert(data.message || "Address updated");

        // Reload data
        if (typeof loadMyAccount === "function") loadMyAccount();
        loadMyAddress();

      } catch (err) {
        console.error("Address update error:", err);
        alert("Failed to update address");
      }
    });
  }

  /* ---------- LOAD ADDRESS WHEN TAB OPENS ---------- */
  document.querySelectorAll(".category-item[data-item='address']")
    .forEach(btn => {
      btn.addEventListener("click", () => {
        setTimeout(loadMyAddress, 100);
      });
    });

});


