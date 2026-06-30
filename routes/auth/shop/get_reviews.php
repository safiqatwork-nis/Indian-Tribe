<?php
/* =====================================================
   CORS – MUST BE FIRST (CRITICAL)
===================================================== */
$allowed_origins = [
    'https://indiantribedemo.brandmindz.com',
    'http://127.0.0.1:5502',
    'http://localhost:5502',
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://127.0.0.1:5503',
];

if (isset($_SERVER['HTTP_ORIGIN']) && in_array($_SERVER['HTTP_ORIGIN'], $allowed_origins)) {
    header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
    header("Access-Control-Allow-Credentials: true");
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Max-Age: 86400");
header("Content-Type: application/json");

/* =====================================================
   PREFLIGHT
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* =====================================================
   ERROR REPORTING (AFTER HEADERS)
===================================================== */
error_reporting(E_ALL);
ini_set('display_errors', 1);

/* =====================================================
   DB CONNECTION
===================================================== */
require_once '../../../config/db.php';

if (!isset($conn) || $conn->connect_error) {
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed"
    ]);
    exit;
}

/* =====================================================
   METHOD CHECK
===================================================== */
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method"
    ]);
    exit;
}

/* =====================================================
   INPUT
===================================================== */
$product_id = intval($_GET['product_id'] ?? 0);

if ($product_id === 0) {
    echo json_encode([
        "success" => false,
        "message" => "product_id is required"
    ]);
    exit;
}

/* =====================================================
   FETCH REVIEWS
===================================================== */
$sql = "
SELECT 
    r.id,
    r.product_id,
    r.rating,
    r.review_text,
    r.photo,
    r.is_verified_purchase,
    r.status,
    r.created_at,
    u.name AS user_name,
    u.profile_image
FROM reviews r
LEFT JOIN users u ON r.user_id = u.id
WHERE r.product_id = ?
  AND (
        r.status = 'active'
     OR r.status = 'approved'
     OR r.status = ''
     OR r.status IS NULL
  )
ORDER BY r.created_at DESC
";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo json_encode([
        "success" => false,
        "message" => "SQL prepare failed",
        "error" => $conn->error
    ]);
    exit;
}

$stmt->bind_param("i", $product_id);
$stmt->execute();
$result = $stmt->get_result();

/* =====================================================
   RESPONSE
===================================================== */
$reviews = [];

while ($row = $result->fetch_assoc()) {
    $reviews[] = $row;
}

echo json_encode([
    "success" => true,
    "count"   => count($reviews),
    "reviews" => $reviews
]);

$stmt->close();
$conn->close();
