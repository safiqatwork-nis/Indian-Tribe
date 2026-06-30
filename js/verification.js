// ==================================================
// VERIFICATION.JS - Dedicated OTP verification
// ==================================================

const AUTH_URL = "https://indiantribe.brandmindz.com/routes/auth/shop/add_user.php";

document.addEventListener("DOMContentLoaded", () => {
    // 1. Get state from sessionStorage
    const registrationData = JSON.parse(sessionStorage.getItem("registrationState"));

    if (!registrationData || !registrationData.email) {
        alert("Session expired or invalid. Please register again.");
        window.location.href = "register.html";
        return;
    }

    // 2. Display the email
    const displayEmail = document.getElementById("displayEmail");
    if (displayEmail) displayEmail.textContent = registrationData.email;

    const verificationForm = document.getElementById("verificationForm");
    const statusMessage = document.getElementById("statusMessage");
    const resendBtn = document.getElementById("resendBtn");
    const resendTimer = document.getElementById("resendTimer");

    // 3. Handle Verification
    if (verificationForm) {
        verificationForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const otpCode = document.getElementById("otpCode").value.trim();
            const verifyBtn = document.getElementById("verifyBtn");

            if (otpCode.length !== 6) {
                updateStatus("Enter 6-digit code", "text-red-500");
                return;
            }

            verifyBtn.disabled = true;
            verifyBtn.textContent = "Verifying...";
            updateStatus("");

            try {
                const response = await fetch(AUTH_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        action: "verify",
                        otp: otpCode,
                        ...registrationData
                    })
                });

                const result = await response.json();

                if (result.success) {
                    updateStatus("Success! Redirecting to login...", "text-green-600");
                    // Clear state
                    sessionStorage.removeItem("registrationState");
                    setTimeout(() => { window.location.href = "login.html"; }, 1500);
                } else {
                    updateStatus(result.message || "Invalid code. Please try again.", "text-red-500");
                    verifyBtn.disabled = false;
                    verifyBtn.textContent = "Verify & Create Account";
                }
            } catch (error) {
                console.error("Verification Error:", error);
                updateStatus("Network error. Please check your connection.", "text-red-500");
                verifyBtn.disabled = false;
                verifyBtn.textContent = "Verify & Create Account";
            }
        });
    }

    // 4. Handle Resend
    if (resendBtn) {
        resendBtn.addEventListener("click", async () => {
            if (resendBtn.disabled) return;
            
            resendBtn.disabled = true;
            resendBtn.textContent = "Sending...";

            try {
                const response = await fetch(AUTH_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        action: "resend",
                        email: registrationData.email,
                        name: registrationData.name
                    })
                });

                const result = await response.json();

                if (result.success) {
                    updateStatus("New code sent!", "text-green-600");
                    startResendTimer();
                } else {
                    updateStatus(result.message || "Failed to resend.", "text-red-500");
                    resendBtn.disabled = false;
                    resendBtn.textContent = "Resend OTP";
                }
            } catch (error) {
                console.error("Resend Error:", error);
                updateStatus("Network error.", "text-red-500");
                resendBtn.disabled = false;
                resendBtn.textContent = "Resend OTP";
            }
        });
    }

    function startResendTimer() {
        let timeLeft = 60;
        resendTimer.classList.remove("hidden");
        resendBtn.classList.add("hidden");

        const interval = setInterval(() => {
            timeLeft--;
            resendTimer.textContent = `Wait ${timeLeft}s to resend`;
            if (timeLeft <= 0) {
                clearInterval(interval);
                resendTimer.classList.add("hidden");
                resendBtn.classList.remove("hidden");
                resendBtn.disabled = false;
                resendBtn.textContent = "Resend OTP";
            }
        }, 1000);
    }

    function updateStatus(msg, colorClass = "") {
        if (!statusMessage) return;
        statusMessage.textContent = msg;
        statusMessage.className = `status-msg mt-6 text-sm font-bold opacity-100 transform transition-all duration-300 ${colorClass}`;
        
        if (msg) {
            statusMessage.style.display = "block";
        }
    }
});
