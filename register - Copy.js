// ==================================================
// REGISTER.JS - Consolidated verify-then-create flow
// Uses only add_user.php for all actions
// ==================================================

// Check for file:// protocol early
if (window.location.protocol === 'file:') {
    console.warn("⚠️ Running from file:// protocol. This will likely cause CORS errors.");
}

const registerForm = document.getElementById("registerForm");
const registerTitle = document.querySelector(".left .heading4");
const otpBlock = document.getElementById("otpBlock");
const otpForm = document.getElementById("otpForm");
const resendOtpBtn = document.getElementById("resendOtpBtn");
const resendTimer = document.getElementById("resendTimer");
const otpMessage = document.getElementById("otpMessage");

// HOLD STATE IN FRONTEND
let registrationState = {
    name: "",
    email: "",
    phone: "",
    password: "",
};

// HELPER: Single URL for all stats
const AUTH_URL = "https://indiantribe.brandmindz.com/routes/auth/shop/add_user.php";

const changeEmailBtn = document.getElementById("changeEmailBtn");

// HELPER: Switch UI
function switchToOtpView(email) {
    registerForm.classList.add("hidden");
    if (registerTitle) registerTitle.classList.add("hidden");
    otpBlock.classList.remove("hidden");
    document.getElementById("otpEmailSpan").textContent = email;
}

// Helper: Switch back to Register View
function switchToRegisterView() {
    otpBlock.classList.add("hidden");
    registerForm.classList.remove("hidden");
    if (registerTitle) registerTitle.classList.remove("hidden");
    const emailInput = document.getElementById("email");
    if(emailInput) emailInput.focus();
}

if(changeEmailBtn) {
    changeEmailBtn.addEventListener("click", switchToRegisterView);
}

function startResendTimer() {
    resendOtpBtn.disabled = true;
    resendOtpBtn.classList.add("text-gray-400", "cursor-not-allowed");
    resendOtpBtn.classList.remove("text-black", "hover:underline");

    let timeLeft = 60;
    resendTimer.classList.remove("hidden");

    const timer = setInterval(() => {
        timeLeft--;
        resendTimer.textContent = `Retry in ${timeLeft}s`;

        if (timeLeft <= 0) {
            clearInterval(timer);
            resendOtpBtn.disabled = false;
            resendOtpBtn.textContent = "Resend OTP";
            resendOtpBtn.classList.remove("text-gray-400", "cursor-not-allowed");
            resendOtpBtn.classList.add("text-black", "hover:underline");
            resendTimer.classList.add("hidden");
        }
    }, 1000);
}

// 1. REGISTER -> INITIATE (Check & Send OTP)
registerForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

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
        console.log("Step 1: Initiating...");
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
            console.log("OTP Sent.");
            switchToOtpView(email);
            startResendTimer();
            document.getElementById("password").value = "";
            document.getElementById("confirmPassword").value = "";
        } else {
            alert(result.message || "Registration failed.");
        }
    } catch (error) {
        console.error("Step 1 Error:", error);
        alert(error.message.includes("404") ? "Error: add_user.php missing!" : "Network Error");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
    }
});

// 2. OTP FORM -> VERIFY & CREATE USER
otpForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const otpInput = document.getElementById("otpInput");
    const verifyBtn = otpForm.querySelector("button");
    const otpCode = otpInput.value.trim();

    if (otpCode.length !== 6) {
        otpMessage.textContent = "Enter 6-digit code";
        otpMessage.className = "mt-2 text-center text-xs font-semibold text-red";
        return;
    }

    verifyBtn.disabled = true;
    verifyBtn.textContent = "Creating Account...";
    otpMessage.textContent = "";

    try {
        console.log("Step 2: Verifying & Creating...");
        const response = await fetch(AUTH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                action: "verify",
                otp: otpCode,
                ...registrationState
            })
        });

        if (response.status === 404) throw new Error("File not found (add_user.php)");

        const result = await response.json();

        if (result.success) {
            otpMessage.textContent = "Success! Redirecting...";
            otpMessage.className = "mt-2 text-center text-xs font-semibold text-green";
            setTimeout(() => { window.location.href = "login.html"; }, 1000);
        } else {
            otpMessage.textContent = result.message || "Invalid OTP";
            otpMessage.className = "mt-2 text-center text-xs font-semibold text-red";
            verifyBtn.disabled = false;
            verifyBtn.textContent = "Verify Code";
        }
    } catch (error) {
        console.error("Verification Error:", error);
        otpMessage.textContent = error.message.includes("404") ? "Error: Backend missing!" : "Network Error";
        otpMessage.className = "mt-2 text-center text-xs font-semibold text-red";
        verifyBtn.disabled = false;
        verifyBtn.textContent = "Verify Code";
    }
});

// 3. RESEND OTP
resendOtpBtn.addEventListener("click", async function () {
    if (this.disabled) return;
    this.disabled = true;
    this.textContent = "Sending...";

    try {
        const response = await fetch(AUTH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                action: "resend",
                email: registrationState.email,
                name: registrationState.name
            })
        });

        if (response.status === 404) throw new Error("File not found");

        const result = await response.json();

        if (result.success) {
            otpMessage.textContent = "New code sent!";
            otpMessage.className = "mt-2 text-center text-xs font-semibold text-green";
            startResendTimer();
        } else {
            otpMessage.textContent = result.message || "Failed to resend";
            otpMessage.className = "mt-2 text-center text-xs font-semibold text-red";
            this.disabled = false;
            this.textContent = "Resend OTP";
        }
    } catch (error) {
        console.error("Resend Error:", error);
        otpMessage.textContent = "Network error";
        this.disabled = false;
        this.textContent = "Resend OTP";
    }
});
