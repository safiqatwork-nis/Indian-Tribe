<?php
/* ======================================================
   ERROR HANDLING (JSON ONLY)
====================================================== */
error_reporting(0);
ini_set('display_errors', 0);

/* ======================================================
   CORS CONFIG (ROBUST & SAFE)
====================================================== */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

$allowed_origins = [
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://127.0.0.1:5501',
    'http://localhost:5501',
    'http://127.0.0.1:8080',
    'http://localhost:8080',
    'https://indiantribedemo.brandmindz.com',
    'https://indiantribe.brandmindz.com'
];

// Handle CORS origin
if ($origin && in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Credentials: true");
} else {
    header("Access-Control-Allow-Origin: *");
}

// CORS headers
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Max-Age: 86400");
header("Content-Type: application/json; charset=UTF-8");

/* ======================================================
   PREFLIGHT REQUEST
====================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* ======================================================
   ONLY GET ALLOWED
====================================================== */
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Only GET method allowed"
    ]);
    exit;
}

/* ======================================================
   DB CONNECTION
====================================================== */
require_once __DIR__ . '/../../../config/db.php';

if (!isset($conn) || !$conn) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed"
    ]);
    exit;
}

/* ======================================================
   FETCH BLOGS
====================================================== */
try {

    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;

    if ($id > 0) {
        $stmt = $conn->prepare("
            SELECT id, title, slug, content, image, created_at
            FROM blogs
            WHERE id = ?
        ");
        $stmt->bind_param("i", $id);
    } else {
        $stmt = $conn->prepare("
            SELECT id, title, slug, content, image, created_at
            FROM blogs
            ORDER BY created_at DESC
        ");
    }

    if (!$stmt) {
        throw new Exception("Prepare failed");
    }

    $stmt->execute();
    $result = $stmt->get_result();

    $blogs = [];
    while ($row = $result->fetch_assoc()) {
        $blogs[] = $row;
    }

    echo json_encode([
        "success" => true,
        "count" => count($blogs),
        "blogs" => $blogs
    ]);

    $stmt->close();
    $conn->close();

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Server error"
    ]);
}
