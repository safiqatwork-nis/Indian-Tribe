<?php
/* ========================================================
   ERROR SAFETY (JSON ONLY)
======================================================== */
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
error_reporting(E_ALL);
ini_set('display_errors', 0);

try {

require_once '../../../config/db.php';

/* ========================================================
   CORS
======================================================== */
$allowed_origins = [
    'http://127.0.0.1:5500',
    'http://127.0.0.1:5503',
     'http://127.0.0.1:5501',
    'https://indiantribedemo.brandmindz.com'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
}

header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    throw new Exception("Invalid request method");
}

/* ========================================================
   INPUT
======================================================== */
$product_id = intval($_POST['product_id'] ?? 0);
if ($product_id <= 0) {
    throw new Exception("product_id is required");
}

/* ========================================================
   DELETE TASTE SEGMENTS (FILES + DB)
======================================================== */
$taste_stmt = $conn->prepare("
    SELECT icon FROM taste_segment WHERE product_id = ?
");
$taste_stmt->bind_param("i", $product_id);
$taste_stmt->execute();
$taste_res = $taste_stmt->get_result();

$taste_dir = __DIR__ . "/../../uploads/taste_segments/";

while ($row = $taste_res->fetch_assoc()) {
    if (!empty($row['icon'])) {
        $file = $taste_dir . $row['icon'];
        if (file_exists($file)) {
            unlink($file);
        }
    }
}
$taste_stmt->close();

$delTaste = $conn->prepare("
    DELETE FROM taste_segment WHERE product_id = ?
");
$delTaste->bind_param("i", $product_id);
$delTaste->execute();
$delTaste->close();

/* ========================================================
   DELETE PRODUCT IMAGES (FILES + DB)
======================================================== */
$img_stmt = $conn->prepare("
    SELECT image_path FROM product_images WHERE product_id = ?
");
$img_stmt->bind_param("i", $product_id);
$img_stmt->execute();
$img_res = $img_stmt->get_result();

$img_dir = __DIR__ . "/../../uploads/products/";

while ($row = $img_res->fetch_assoc()) {
    if (!empty($row['image_path'])) {
        $file = $img_dir . $row['image_path'];
        if (file_exists($file)) {
            unlink($file);
        }
    }
}
$img_stmt->close();

$delImgs = $conn->prepare("
    DELETE FROM product_images WHERE product_id = ?
");
$delImgs->bind_param("i", $product_id);
$delImgs->execute();
$delImgs->close();

/* ========================================================
   DELETE PRODUCT VARIATIONS (FILES + DB)
======================================================== */
$delVars = $conn->prepare("
    DELETE FROM product_variations WHERE product_id = ?
");
if ($delVars) {
    $delVars->bind_param("i", $product_id);
    $delVars->execute();
    $delVars->close();
}

/* ========================================================
   DELETE PRODUCT
======================================================== */
$prod_stmt = $conn->prepare("
    DELETE FROM products WHERE id = ?
");
$prod_stmt->bind_param("i", $product_id);
$prod_stmt->execute();

if ($prod_stmt->affected_rows === 0) {
    throw new Exception("Product not found or already deleted");
}

$prod_stmt->close();

/* ========================================================
   SUCCESS
======================================================== */
echo json_encode([
    "success" => true,
    "message" => "Product deleted successfully"
]);
exit;

} catch (Throwable $e) {

http_response_code(400);
echo json_encode([
    "success" => false,
    "message" => $e->getMessage()
]);
exit;
}
