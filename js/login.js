/**
 * Login Functionality for Indian Tribe
 * Handles user authentication via login_user.php
 */

document.addEventListener("DOMContentLoaded", () => {
    // Select all potential login forms
    const loginForms = [
        document.querySelector(".login-block form"),
        document.getElementById("modal-login-form")
    ].filter(form => form !== null);

    if (loginForms.length === 0) {
        return;
    }

    // Password Toggle Logic
    document.querySelectorAll(".toggle-password").forEach(button => {
        button.addEventListener("click", () => {
            const targetId = button.getAttribute("data-target");
            const passwordInput = document.getElementById(targetId);

            if (passwordInput) {
                const isPassword = passwordInput.type === "password";
                passwordInput.type = isPassword ? "text" : "password";

                // Toggle the eye icon class
                button.classList.toggle("ph-eye");
                button.classList.toggle("ph-eye-slash");
            }
        });
    });

    loginForms.forEach(form => {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            // Find inputs within the current form
            const emailInput = form.querySelector('input[type="email"]') || form.querySelector('#username') || form.querySelector('#modal-username');
            const passwordInput = form.querySelector('input[type="password"]') || form.querySelector('#password') || form.querySelector('#modal-password');
            const submitBtn = form.querySelector("button");

            if (!emailInput || !passwordInput) {
                console.error("Form inputs not found for", form);
                return;
            }

            const email = emailInput.value.trim();
            const password = passwordInput.value.trim();

            if (!email || !password) {
                alert("Please enter both email and password.");
                return;
            }

            // Disable button to prevent double submission
            const originalBtnText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = "Logging in...";

            const payload = {
                email: email,
                password: password
            };

            try {
                console.log("Attempting login via JSON...");
                const response = await fetch("https://indiantribe.brandmindz.com/routes/auth/shop/login_user.php", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                });

                const rawText = await response.text();
                // console.log("Raw server response:", rawText);

                let result;
                try {
                    result = JSON.parse(rawText);
                } catch (jsonErr) {
                    console.error("Failed to parse JSON:", jsonErr);
                    alert("Server error: Received invalid response from login API.");
                    return;
                }

                if (result.success) {
                    console.log("Login successful:", result);

                    if (result.user) {
                        localStorage.setItem("user_id", result.user.id || result.user.user_id);
                        localStorage.setItem("user_name", result.user.name || result.user.user_name);
                        localStorage.setItem("user_email", result.user.email);
                        localStorage.setItem("user_role", result.user.role || "user");
                    } else if (result.user_id) {
                        localStorage.setItem("user_id", result.user_id);
                    }

                    alert(result.message || "Login successful!");
                    // Redirect to index.html after successful login
                    window.location.href = "index.html";
                } else {
                    console.warn("Login failed:", result.message);
                    alert(result.message || "Invalid credentials. Please try again.");
                }
            } catch (error) {
                console.error("Fetch error during login:", error);
                alert("Network error: Could not reach the login server. Please try again later.");
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalBtnText;
            }
        });
    });
});


