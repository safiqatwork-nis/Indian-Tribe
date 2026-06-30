<?php
// FILE: add_user.php
// PURPOSE: Handles User Registration Flow (Initiate, Verify, Resend)
// NOTE: Replaces the need for separate register.php, verify_otp.php, resend_otp.php

// 1. CORS Handle
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// 2. Database & Helpers
require_once "../../../config/db.php";
// We rely on otp_helper.php for the send/verify logic functions
require_once "otp_helper.php";

if (!isset($conn)) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database connection failed"]);
    exit;
}

// 3. Read Input
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);

if (!$data) {
    echo json_encode(["success" => false, "message" => "Invalid JSON input"]);
    exit;
}

// determine action: 'initiate', 'verify', or 'resend'
$action = $data['action'] ?? 'initiate';

// =================================================================
// ACTION: INITIATE (Step 1: Check available, Send OTP)
// =================================================================
if ($action === 'initiate') {
    $name  = trim($data['name'] ?? '');
    $email = trim($data['email'] ?? '');
    $phone = trim($data['phone'] ?? '');
    $pass  = $data['password'] ?? '';

    if (!$name || !$email || !$phone || !$pass) {
        echo json_encode(["success" => false, "message" => "All fields are required"]);
        exit;
    }

    // Check if email already exists
    $check = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $check->bind_param("s", $email);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        echo json_encode(["success" => false, "message" => "Email already registered"]);
        exit;
    }

    // Send OTP
    if (sendOtp($email, $name)) {
        echo json_encode(["success" => true, "message" => "OTP Sent. Please verify."]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Failed to send OTP"]);
    }
    exit;
}

// =================================================================
// ACTION: VERIFY (Step 2: Verify OTP, Then Create User)
// =================================================================
elseif ($action === 'verify') {
    $email = trim($data['email'] ?? '');
    $otp   = trim($data['otp'] ?? '');
    $name  = trim($data['name'] ?? '');
    $phone = trim($data['phone'] ?? '');
    $pass  = $data['password'] ?? '';

    if (!$email || !$otp || !$name || !$pass) {
        echo json_encode(["success" => false, "message" => "Missing verification data"]);
        exit;
    }

    // Verify OTP
    if (verifyOtp($email, $otp)) {
        // OTP Success -> NOW we insert the user
        
        // Double check duplicate
        $check = $conn->prepare("SELECT id FROM users WHERE email = ?");
        $check->bind_param("s", $email);
        $check->execute();
        if ($check->get_result()->num_rows > 0) {
            echo json_encode(["success" => false, "message" => "User already created"]);
            exit;
        }

        $hash = password_hash($pass, PASSWORD_BCRYPT);
        $role = 'user';
        $verified = 1;
        $terms = 1;

        $stmt = $conn->prepare("INSERT INTO users (name, phone, email, role, password_hash, is_verified, agreed_terms) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("sssssis", $name, $phone, $email, $role, $hash, $verified, $terms);

        if ($stmt->execute()) {
            echo json_encode(["success" => true, "message" => "Account created successfully"]);
        } else {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "DB Error: " . $stmt->error]);
        }
    } else {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid or expired OTP"]);
    }
    exit;
}

// =================================================================
// ACTION: RESEND (Resend OTP to email)
// =================================================================
elseif ($action === 'resend') {
    $email = trim($data['email'] ?? '');
    $name  = trim($data['name'] ?? 'User');

    if (!$email) {
        echo json_encode(["success" => false, "message" => "Email required"]);
        exit;
    }

    if (sendOtp($email, $name)) {
        echo json_encode(["success" => true, "message" => "OTP resent successfully"]);
    } else {
        echo json_encode(["success" => false, "message" => "Failed to send OTP"]);
    }
    exit;
}

else {
    echo json_encode(["success" => false, "message" => "Invalid action"]);
    exit;
}
?>
