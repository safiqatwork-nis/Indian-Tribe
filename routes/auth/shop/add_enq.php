<?php
/* ===============================
   CORS HEADERS
================================ */
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* ===============================
   DB CONNECTION
================================ */
require_once "../../../config/db.php";

/* ===============================
   INPUTS
================================ */
$name    = trim($_POST['name'] ?? '');
$email   = trim($_POST['email'] ?? '');
$phone   = trim($_POST['phone'] ?? '');
$message = trim($_POST['message'] ?? '');

/* ===============================
   VALIDATION
================================ */
if ($name === '' || $email === '' || $phone === '' || $message === '') {
    echo json_encode([
        "success" => false,
        "message" => "All fields are required"
    ]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid email address"
    ]);
    exit;
}

/* ===============================
   INSERT QUERY
================================ */
try {
    $stmt = $conn->prepare("
        INSERT INTO enquiries (name, email, phone, message)
        VALUES (?, ?, ?, ?)
    ");

    $stmt->bind_param("ssss", $name, $email, $phone, $message);

    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "message" => "Enquiry submitted successfully"
        ]);
    } else {
        throw new Exception("Insert failed");
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Server error. Please try again later"
    ]);
}
