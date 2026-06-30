/**
 * Auth UI Handler
 * Manages the dynamic logout/dashboard/login dropdown in the header.
 */

document.addEventListener("DOMContentLoaded", () => {
    updateAuthUI();
});

function updateAuthUI() {
    const userId = localStorage.getItem("user_id");
    const userName = localStorage.getItem("user_name") || "User";
    const loginPopup = document.querySelector(".login-popup");

    if (!loginPopup) return;

    if (userId) {
        // User is authenticated
        loginPopup.innerHTML = `
            <div class="mb-4 text-center">
                <div class="font-semibold text-lg">Hello, ${userName}!</div>
               
            </div>
            <div class="flex flex-col gap-5">
                <a href="my-account.html" class="button-main bg-black text-white w-full text-center block rounded-lg py-2">Dashboard</a>
                <button id="logoutBtn" class="button-main bg-white text-black border border-black w-full text-center block rounded-lg py-2 hover:bg-gray-50 transition-colors">Logout</button>
            </div>
        `;

        // Attach logout listener
        const logoutBtn = document.getElementById("logoutBtn");
        if (logoutBtn) {
            logoutBtn.addEventListener("click", () => {
                localStorage.removeItem("user_id");
                localStorage.removeItem("user_name");
                localStorage.removeItem("user_email");
                localStorage.removeItem("user_role");
                localStorage.removeItem("user");
                localStorage.removeItem("admin");
                localStorage.removeItem("shop_id");

                alert("You have been logged out successfully.");
                window.location.href = "login.html";
            });
        }
    } else {
        // Guest user - default state (Login/Register)
        loginPopup.innerHTML = `
            <a href="login.html" class="button-main w-full text-center block rounded-lg py-2 bg-black text-white">Login</a>
            <div class="text-secondary text-center mt-3 pb-4">Don’t have an account? <a
                    href="register.html" class="text-black pl-1 hover:underline font-semibold">Register</a>
            </div>
            <a href="login.html"
                class="button-main bg-white text-black border border-line w-full text-center block rounded-lg py-2 hover:bg-gray-50 transition-colors">My Account</a>
        `;
    }
}

// Export for manual updates if needed
window.updateAuthUI = updateAuthUI;
