document.addEventListener("DOMContentLoaded", () => {
    const authButton = document.getElementById("authButton");

    // Check if user is logged in by looking for user_id in localStorage
    const userId = localStorage.getItem("user_id");

    // Show "Logout" if user is logged in, else show "Login"
    if (userId) {
        // If user is logged in, display "Logout" button
        authButton.textContent = "Logout";

        // Add event listener for logout
        authButton.addEventListener("click", () => {
            // Clear user data from localStorage
            localStorage.removeItem("user_id");
            localStorage.removeItem("user_name");
            localStorage.removeItem("user_email");
            localStorage.removeItem("user_role");
            localStorage.removeItem("user");
            localStorage.removeItem("admin");
            localStorage.removeItem("shop_id");

            // Redirect to the login page or reload the page
            alert("You have been logged out.");
            window.location.href = "login.html"; // Redirecting to login page
        });
    } else {
        // If user is not logged in, display "Login" button
        authButton.textContent = "Login";

        // Add event listener for login
        authButton.addEventListener("click", () => {
            window.location.href = "login.html"; // Redirect to login page
        });
    }
});
