<?php
error_reporting(E_ALL);          // 🔥 TEMPORARILY ENABLE
ini_set('display_errors', 1);    // 🔥 TO SEE REAL ERRORS

header("Content-Type: application/json");

/* ================= CORS ================= */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = [
    'http://127.0.0.1:5501',
    'http://127.0.0.1:5503',
    'http://localhost:5501',
    'https://indiantribedemo.brandmindz.com'
];

if ($origin && in_array($origin, $allowed)) {
    header("Access-Control-Allow-Origin: $origin");
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once "../../../config/db.php";

/* ================= VALIDATE USER ID ================= */
if (!isset($_GET['user_id']) || !is_numeric($_GET['user_id'])) {
    echo json_encode([
        "success" => false,
        "message" => "user_id missing"
    ]);
    exit;
}

$userId = (int) $_GET['user_id'];

/* ================= FETCH USER ================= */
$sql = "
    SELECT
        id,
        name,
        email,
        phone,
        address_line1,
        address_line2,
        city,
        state,
        pincode,
        profile_image
    FROM users
    WHERE id = ?
";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo json_encode([
        "success" => false,
        "message" => "Prepare failed",
        "error" => $conn->error
    ]);
    exit;
}

$stmt->bind_param("i", $userId);
$stmt->execute();

$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user) {
    echo json_encode([
        "success" => false,
        "message" => "User not found"
    ]);
    exit;
}

/* ================= RESPONSE ================= */
echo json_encode([
    "success" => true,
    "user" => $user
]);
