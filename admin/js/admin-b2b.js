// ========= CONFIG =========
const B2B_API_BASE = "https://indiantribe.brandmindz.com/routes/enquiries";

let allB2BEnquiries = [];
let filteredB2BEnquiries = [];
let currentB2BPage = 1;
const b2bPageSize = 10;

// ========= INIT =========
document.addEventListener("DOMContentLoaded", () => {
  // Load once when admin opens (if initial load includes b2b)
  loadB2BEnquiries();

  // Search
  const searchInput = document.getElementById("b2bEnquirySearch");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      currentB2BPage = 1;
      applyB2BFiltersAndRender();
    });
  }

  // Date filter
  const dateFilter = document.getElementById("b2bEnquiryDateFilter");
  if (dateFilter) {
    dateFilter.addEventListener("change", () => {
      currentB2BPage = 1;
      applyB2BFiltersAndRender();
    });
  }

  // Pagination
  const prevBtn = document.getElementById("b2bEnquiryPrevBtn");
  const nextBtn = document.getElementById("b2bEnquiryNextBtn");

  if (prevBtn && nextBtn) {
    prevBtn.addEventListener("click", () => {
      if (currentB2BPage > 1) {
        currentB2BPage--;
        renderB2BTable();
      }
    });

    nextBtn.addEventListener("click", () => {
      const totalPages = Math.ceil(filteredB2BEnquiries.length / b2bPageSize) || 1;
      if (currentB2BPage < totalPages) {
        currentB2BPage++;
        renderB2BTable();
      }
    });
  }

  // Reload when B2B sidebar menu clicked
  document
    .querySelectorAll('.admin-sidebar .nav-link[data-target="b2b-enquiries"]')
    .forEach((link) => {
      link.addEventListener("click", () => {
        loadB2BEnquiries();
      });
    });
});

// ========= LOAD B2B ENQUIRIES =========
async function loadB2BEnquiries() {
  const loading = document.getElementById("b2bEnquiryLoading");
  const tableWrapper = document.getElementById("b2bEnquiryTableWrapper");
  const paginationWrapper = document.getElementById("b2bEnquiryPaginationWrapper");
  const tableBody = document.getElementById("b2bEnquiryTableBody");
  const countBadge = document.getElementById("b2bEnquiryCount");

  if (!loading || !tableWrapper || !tableBody || !countBadge) return;

  tableWrapper.classList.add("d-none");
  paginationWrapper?.classList.add("d-none");
  loading.classList.remove("d-none");
  tableBody.innerHTML = "";

  try {
    const res = await fetch(`${B2B_API_BASE}/get_b2b_enquiries.php`);
    const data = await res.json();

    if (!data.success || !Array.isArray(data.data)) {
      showToast("Failed to load B2B enquiries", "error");
      loading.classList.add("d-none");
      return;
    }

    allB2BEnquiries = data.data;
    countBadge.textContent = `${allB2BEnquiries.length} enquiries`;

    currentB2BPage = 1;
    applyB2BFiltersAndRender();
  } catch (err) {
    console.error(err);
    showToast("Error fetching B2B enquiries", "error");
    loading.classList.add("d-none");
  }
}

// ========= FILTER + RENDER =========
function applyB2BFiltersAndRender() {
  const searchInput = document.getElementById("b2bEnquirySearch");
  const dateFilter = document.getElementById("b2bEnquiryDateFilter");

  const searchTerm = (searchInput?.value || "").toLowerCase().trim();
  const dateValue = dateFilter?.value || "all";

  filteredB2BEnquiries = allB2BEnquiries.filter((item) => {
    // Search filter
    const productName = item.product_name || `Product ID: ${item.product_id}`;
    const combined = `${item.company_name} ${item.contact_name} ${item.email} ${item.phone} ${productName} ${item.notes} ${item.delivery_location}`.toLowerCase();
    if (searchTerm && !combined.includes(searchTerm)) return false;

    // Date filter
    if (dateValue !== "all" && item.created_at) {
      const created = new Date(item.created_at);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (dateValue === "today") {
        const sameDay = created.toDateString() === today.toDateString();
        if (!sameDay) return false;
      } else if (dateValue === "7days") {
        const sevenAgo = new Date(today);
        sevenAgo.setDate(today.getDate() - 7);
        if (created < sevenAgo) return false;
      } else if (dateValue === "month") {
        const sameMonth = created.getMonth() === today.getMonth() && created.getFullYear() === today.getFullYear();
        if (!sameMonth) return false;
      }
    }

    return true;
  });

  renderB2BTable();
}

function renderB2BTable() {
  const loading = document.getElementById("b2bEnquiryLoading");
  const tableWrapper = document.getElementById("b2bEnquiryTableWrapper");
  const paginationWrapper = document.getElementById("b2bEnquiryPaginationWrapper");
  const tableBody = document.getElementById("b2bEnquiryTableBody");
  const pageInfo = document.getElementById("b2bEnquiryPageInfo");
  const countBadge = document.getElementById("b2bEnquiryCount");

  if (!loading || !tableWrapper || !tableBody) return;

  loading.classList.add("d-none");
  tableWrapper.classList.remove("d-none");

  tableBody.innerHTML = "";

  if (filteredB2BEnquiries.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center py-4 text-muted">
          No B2B enquiries found
        </td>
      </tr>`;
    paginationWrapper?.classList.add("d-none");
    pageInfo && (pageInfo.textContent = "");
    countBadge && (countBadge.textContent = "0 enquiries");
    return;
  }

  const totalPages = Math.ceil(filteredB2BEnquiries.length / b2bPageSize) || 1;
  if (currentB2BPage > totalPages) currentB2BPage = totalPages;

  const startIndex = (currentB2BPage - 1) * b2bPageSize;
  const endIndex = startIndex + b2bPageSize;

  const pageItems = filteredB2BEnquiries.slice(startIndex, endIndex);

  pageItems.forEach((item, idx) => {
    const formattedDate = formatDateTime(item.created_at);
    const rowNumber = startIndex + idx + 1;
    const productName = item.product_name || `Product ID: ${item.product_id}`;

    tableBody.insertAdjacentHTML(
      "beforeend",
      `
      <tr id="b2bEnqRow_${item.id}">
        <td>${rowNumber}</td>
        <td><strong>${escapeHtml(item.company_name)}</strong></td>
        <td>${escapeHtml(item.contact_name)}</td>
        <td>${escapeHtml(item.email)}</td>
        <td>${escapeHtml(item.phone)}</td>
        <td>${escapeHtml(productName)}</td>
        <td>${escapeHtml(item.quantity)}</td>
        <td>${formattedDate}</td>
        <td class="text-center">
          <button class="btn btn-sm btn-outline-primary" onclick="openB2BMessageModal(${item.id})">
            <i class="fas fa-eye"></i> View
          </button>
        </td>
      </tr>`
    );
  });

  // Pagination UI update
  if (filteredB2BEnquiries.length > b2bPageSize) {
    paginationWrapper?.classList.remove("d-none");
    if (pageInfo) {
      pageInfo.textContent = `Showing ${startIndex + 1} - ${Math.min(endIndex, filteredB2BEnquiries.length)} of ${filteredB2BEnquiries.length}`;
    }
  } else {
    paginationWrapper?.classList.add("d-none");
  }

  if (countBadge) {
    countBadge.textContent = `${filteredB2BEnquiries.length} enquiries`;
  }
}

// ========= MODAL OPENS =========
function openB2BMessageModal(id) {
  const item = allB2BEnquiries.find((x) => String(x.id) === String(id));
  if (!item) return;

  const companyNameEl = document.getElementById("b2bModalCompanyName");
  const contactNameEl = document.getElementById("b2bModalContactName");
  const emailEl = document.getElementById("b2bModalEmail");
  const phoneEl = document.getElementById("b2bModalPhone");
  const productEl = document.getElementById("b2bModalProductName");
  const qtyEl = document.getElementById("b2bModalQuantity");
  const gstEl = document.getElementById("b2bModalGst");
  const locationEl = document.getElementById("b2bModalLocation");
  const preferredContactEl = document.getElementById("b2bModalPreferredContact");
  const dateEl = document.getElementById("b2bModalDate");
  const reqsEl = document.getElementById("b2bModalRequirements");

  if (companyNameEl) companyNameEl.textContent = item.company_name;
  if (contactNameEl) contactNameEl.textContent = item.contact_name;
  if (emailEl) emailEl.textContent = item.email;
  if (phoneEl) phoneEl.textContent = item.phone;
  if (productEl) productEl.textContent = item.product_name ? `${item.product_name} (ID: ${item.product_id})` : `Product ID: ${item.product_id}`;
  if (qtyEl) qtyEl.textContent = item.quantity;
  if (gstEl) gstEl.textContent = item.gst_no || 'N/A';
  if (locationEl) locationEl.textContent = item.delivery_location;
  if (preferredContactEl) preferredContactEl.textContent = item.preferred_contact || 'Email';
  if (dateEl) dateEl.textContent = formatDateTime(item.created_at);
  if (reqsEl) reqsEl.textContent = item.notes || '(No notes/requirements specified)';

  // Open modal
  const modalEl = document.getElementById("b2bMessageModal");
  if (modalEl) {
    const modal = new bootstrap.Modal(modalEl);
    modal.show();
  }
}

// ========= UTILITIES =========
function formatDateTime(dateStr) {
  if (!dateStr) return "N/A";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (e) {
    return dateStr;
  }
}

function escapeHtml(text) {
  if (!text) return "";
  return text
    .toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
