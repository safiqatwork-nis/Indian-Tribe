/**
 * Auth UI Handler
 * Profile icon hover popup on all pages.
 * Guest: Login + Register | Logged in: Dashboard + Logout
 */

const AUTH_STORAGE_KEYS = [
  "user_id",
  "user_name",
  "user_email",
  "user_role",
  "user",
  "admin",
  "shop_id",
  "cart_total",
];

function logoutUser(redirectTo = "login.html") {
  AUTH_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
  alert("You have been logged out successfully.");
  window.location.href = redirectTo;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function getGuestPopupHTML() {
  return `
    <a href="login.html" class="button-main w-full text-center block">Login</a>
    <a href="register.html" class="button-main bg-white text-black border border-black w-full text-center block mt-3">Register</a>
  `;
}

function getLoggedInPopupHTML(userName) {
  return `
    <div class="mb-4 text-center">
      <div class="font-semibold text-lg">Hello, ${escapeHtml(userName)}!</div>
    </div>
    <div class="flex flex-col gap-3">
      <a href="my-account.html" class="button-main bg-black text-white w-full text-center block">Dashboard</a>
      <button type="button" class="auth-logout-btn button-main bg-white text-black border border-black w-full text-center block">Logout</button>
    </div>
  `;
}

function updateAuthUI() {
  const userId = localStorage.getItem("user_id");
  const userName = localStorage.getItem("user_name") || "User";
  const loginPopups = document.querySelectorAll(".login-popup");

  loginPopups.forEach((popup) => {
    popup.innerHTML = userId
      ? getLoggedInPopupHTML(userName)
      : getGuestPopupHTML();

    popup.querySelector(".auth-logout-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      logoutUser();
    });
  });

  document.querySelectorAll(".user-icon").forEach((container) => {
    container.querySelector(".user-name-display")?.remove();

    if (userId) {
      const nameSpan = document.createElement("span");
      nameSpan.className =
        "user-name-display max-md:hidden ml-2 font-semibold text-white";
      nameSpan.textContent = userName;

      const icon = container.querySelector("i.ph-user, i.ph-bold.ph-user");
      if (icon) {
        icon.insertAdjacentElement("afterend", nameSpan);
      } else {
        container.prepend(nameSpan);
      }
    }
  });
}

function initUserIconPopups() {
  const isTouchDevice = window.matchMedia("(hover: none)").matches;

  document.querySelectorAll(".user-icon").forEach((userIcon) => {
    const popup = userIcon.querySelector(".login-popup");
    if (!popup) return;

    if (isTouchDevice) {
      userIcon.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = popup.classList.contains("open");
        document
          .querySelectorAll(".login-popup.open")
          .forEach((p) => p.classList.remove("open"));
        if (!isOpen) popup.classList.add("open");
      });
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".user-icon")) {
      document
        .querySelectorAll(".login-popup.open")
        .forEach((p) => p.classList.remove("open"));
    }
  });

  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href*="my-account.html"]');
    if (link && !localStorage.getItem("user_id")) {
      e.preventDefault();
      window.location.href = "login.html";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateAuthUI();
  initUserIconPopups();
});

window.updateAuthUI = updateAuthUI;
window.logoutUser = logoutUser;
