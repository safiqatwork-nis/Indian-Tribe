<?php
/* =====================================================
   DEBUG: CONFIRM API IS HIT
===================================================== */
file_put_contents(
    __DIR__ . '/review_debug.log',
    date('Y-m-d H:i:s') . " - Reached add_review.php\n",
    FILE_APPEND
);

/* =====================================================
   CORS – MUST BE FIRST OUTPUT
===================================================== */
$allowed_origins = [
    'https://indiantribedemo.brandmindz.com',
    'http://127.0.0.1:5502',
    'http://localhost:5502',
    'http://127.0.0.1:5503',
];

if (isset($_SERVER['HTTP_ORIGIN']) && in_array($_SERVER['HTTP_ORIGIN'], $allowed_origins)) {
    header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
    header("Access-Control-Allow-Credentials: true");
}

header("Access-Control-Allow-Methods: POST, OPTIONS");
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
   INPUTS
===================================================== */
$user_id     = intval($_POST['user_id'] ?? 0);
$product_id  = intval($_POST['product_id'] ?? 0);
$rating      = intval($_POST['rating'] ?? 0);
$review_text = trim($_POST['review_text'] ?? '');

if ($user_id === 0 || $product_id === 0 || $rating < 1 || $rating > 5) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid or missing required fields"
    ]);
    exit;
}

/* =====================================================
   IMAGE UPLOAD
===================================================== */
$photo_name = null;

if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {

    $allowed_ext = ['jpg', 'jpeg', 'png', 'webp'];
    $max_size = 2 * 1024 * 1024; // 2MB

    $file_tmp  = $_FILES['photo']['tmp_name'];
    $file_name = $_FILES['photo']['name'];
    $file_size = $_FILES['photo']['size'];
    $file_ext  = strtolower(pathinfo($file_name, PATHINFO_EXTENSION));

    if (!in_array($file_ext, $allowed_ext)) {
        echo json_encode(["success" => false, "message" => "Invalid image type"]);
        exit;
    }

    if ($file_size > $max_size) {
        echo json_encode(["success" => false, "message" => "Image size exceeds 2MB"]);
        exit;
    }

    $upload_dir = __DIR__ . '/../../uploads/reviews/';

    if (!is_dir($upload_dir)) {
        mkdir($upload_dir, 0755, true);
    }

    if (!is_writable($upload_dir)) {
        echo json_encode(["success" => false, "message" => "Upload folder not writable"]);
        exit;
    }

    $photo_name = 'review_' . time() . '_' . $user_id . '.' . $file_ext;
    $target = $upload_dir . $photo_name;

    if (!move_uploaded_file($file_tmp, $target)) {
        echo json_encode(["success" => false, "message" => "Image upload failed"]);
        exit;
    }
}

/* =====================================================
   PURCHASE VERIFICATION
===================================================== */
$check_sql = "
    SELECT o.id 
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    WHERE o.user_id = ? 
      AND oi.product_id = ? 
      AND o.status = 'completed'
    LIMIT 1
";
$check_stmt = $conn->prepare($check_sql);
$check_stmt->bind_param("ii", $user_id, $product_id);
$check_stmt->execute();
$check_res = $check_stmt->get_result();

if ($check_res->num_rows === 0) {
    echo json_encode([
        "success" => false,
        "message" => "You must purchase this product and have it delivered to write a review."
    ]);
    exit;
}
$check_stmt->close();

/* Fetch user details for the review */
$user_sql = "SELECT name, email FROM users WHERE id = ? LIMIT 1";
$user_stmt = $conn->prepare($user_sql);
$user_stmt->bind_param("i", $user_id);
$user_stmt->execute();
$user_data = $user_stmt->get_result()->fetch_assoc();
$user_name = $user_data['name'] ?? 'Customer';
$user_email = $user_data['email'] ?? '';
$user_stmt->close();

/* =====================================================
   INSERT REVIEW (MATCHING YOUR TABLE)
===================================================== */
$sql = "
INSERT INTO reviews
(product_id, user_id, rating, review_text, email, photo, is_verified_purchase, status)
VALUES (?, ?, ?, ?, ?, ?, 1, 'approved')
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

$stmt->bind_param(
    "iiisss",
    $product_id,
    $user_id,
    $rating,
    $review_text,
    $user_email,
    $photo_name
);

if ($stmt->execute()) {
    echo json_encode([
        "success" => true,
        "message" => "Review added successfully"
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Insert failed",
        "error" => $stmt->error
    ]);
}

$stmt->close();
$conn->close();
