<?php
/* =====================================================
   ERROR HANDLING (NO HTML OUTPUT)
===================================================== */
error_reporting(0);
ini_set('display_errors', 0);

/* =====================================================
   CORS HEADERS (MUST BE FIRST)
===================================================== */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

$allowed_origins = [
    'http://127.0.0.1:5501',
    'http://localhost:5501',
    'https://indiantribedemo.brandmindz.com'
];

if (in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
} else {
    header("Access-Control-Allow-Origin: *");
}

header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

/* =====================================================
   PREFLIGHT REQUEST
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* =====================================================
   DATABASE
===================================================== */
require_once "../../../config/db.php";

/* =====================================================
   INPUT VALIDATION
===================================================== */
$userId = intval($_POST['user_id'] ?? 0);

if ($userId <= 0 || !isset($_FILES['image'])) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid request"
    ]);
    exit;
}

/* =====================================================
   FILE VALIDATION
===================================================== */
$file = $_FILES['image'];
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowed_ext = ['jpg', 'jpeg', 'png', 'webp'];

if (!in_array($ext, $allowed_ext)) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid image type"
    ]);
    exit;
}

/* =====================================================
   UPLOAD DIRECTORY
===================================================== */
$uploadDir = __DIR__ . "/../../../uploads/users/";
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

/* =====================================================
   SAVE FILE
===================================================== */
$fileName = "user_{$userId}_" . time() . "." . $ext;
$filePath = $uploadDir . $fileName;

if (!move_uploaded_file($file['tmp_name'], $filePath)) {
    echo json_encode([
        "success" => false,
        "message" => "Failed to upload image"
    ]);
    exit;
}

/* =====================================================
   UPDATE DATABASE
===================================================== */
$imageUrl = "https://indiantribedemo.brandmindz.com/uploads/users/" . $fileName;

$stmt = $conn->prepare("UPDATE users SET profile_image = ? WHERE id = ?");
$stmt->bind_param("si", $imageUrl, $userId);
$stmt->execute();

/* =====================================================
   RESPONSE
===================================================== */
echo json_encode([
    "success" => true,
    "profile_image" => $imageUrl
]);
