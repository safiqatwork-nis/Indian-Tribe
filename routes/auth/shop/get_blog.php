<?php
/* ===============================
   ERROR HANDLING (NO HTML)
================================ */
error_reporting(0);
ini_set('display_errors', 0);

/* ===============================
   CORS CONFIG (SAFE + PROD)
================================ */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

$allowed_origins = [
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://127.0.0.1:8080',
    'http://localhost:8080',
    'https://indiantribedemo.brandmindz.com'
];

// Allow file:// protocol
if ($origin === 'null') {
    header("Access-Control-Allow-Origin: *");
} elseif (in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Credentials: true");
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Max-Age: 86400");
header("Content-Type: application/json");

/* ===============================
   PREFLIGHT
================================ */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* ===============================
   METHOD CHECK
================================ */
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method"
    ]);
    exit;
}

/* ===============================
   DB CONNECTION
================================ */
require_once '../../../config/db.php';

if (!$conn) {
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed"
    ]);
    exit;
}

/* ===============================
   INPUT
================================ */
$blog_id = intval($_GET['blog_id'] ?? 0);

if ($blog_id === 0) {
    echo json_encode([
        "success" => false,
        "message" => "blog_id is required"
    ]);
    exit;
}

/* ===============================
   FETCH BLOG
================================ */
$stmt = $conn->prepare("
    SELECT id, title, slug, content, image, created_at
    FROM blogs
    WHERE id = ?
");
$stmt->bind_param("i", $blog_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    echo json_encode([
        "success" => false,
        "message" => "Blog not found"
    ]);
    exit;
}

$blog = $result->fetch_assoc();

echo json_encode([
    "success" => true,
    "blog" => $blog
]);

$stmt->close();
$conn->close();
