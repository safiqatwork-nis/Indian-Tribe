// ==================================================
// REGISTER.JS - Redirect to Verification Flow
// ==================================================

// Check for file:// protocol early
if (window.location.protocol === 'file:') {
    console.warn("⚠️ Running from file:// protocol. This will likely cause CORS errors.");
}

const getEl = (id) => document.getElementById(id);

// HELPER: Single URL for all stats
const AUTH_URL = "https://indiantribe.brandmindz.com/routes/auth/shop/add_user.php";

// HOLD STATE IN FRONTEND
let registrationState = {
    name: "",
    email: "",
    phone: "",
    password: "",
};

// Password Toggle Logic
document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", function() {
        const targetId = this.getAttribute("data-target");
        const input = document.getElementById(targetId);
        if (input) {
            const isPassword = input.type === "password";
            input.type = isPassword ? "text" : "password";
            this.classList.toggle("ph-eye", !isPassword);
            this.classList.toggle("ph-eye-slash", isPassword);
        }
    });
});

// 1. REGISTER -> INITIATE (Check & Send OTP)
const registerForm = getEl("registerForm");
if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const name = getEl("name").value.trim();
        const email = getEl("email").value.trim();
        const phone = getEl("phone").value.trim();
        const password = getEl("password").value;
        const confirmPassword = getEl("confirmPassword").value;

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        registrationState = { name, email, phone, password };

        const submitBtn = e.target.querySelector("button");
        const originalBtnText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending OTP...";

        try {
            console.log("Step 1: Initiating registration for:", email);
            const response = await fetch(AUTH_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "initiate",
                    ...registrationState
                })
            });

            if (response.status === 404) throw new Error("File not found (add_user.php)");

            const result = await response.json();

            if (result.success) {
                console.log("OTP Sent Successfully. Redirecting to verification page...");
                
                // STORE STATE FOR THE NEXT PAGE
                sessionStorage.setItem("registrationState", JSON.stringify(registrationState));
                
                // REDIRECT TO VERIFICATION PAGE
                window.location.href = "verification.html";
            } else {
                alert(result.message || "Registration failed.");
            }
        } catch (error) {
            console.error("Step 1 Error:", error);
            alert(error.message.includes("404") ? "Error: add_user.php missing on server!" : "Network Connection Error. Please try again.");
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
        }
    });
}
