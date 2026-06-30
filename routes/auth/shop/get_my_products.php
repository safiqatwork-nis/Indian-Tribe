<?php
/* =====================================================
   HARD CORS FIX (SAFE & WHITELISTED)
===================================================== */
$allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://indiantribedemo.brandmindz.com"
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if ($origin && in_array($origin, $allowedOrigins)) {
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Credentials: true");
} else {
    header("Access-Control-Allow-Origin: *"); // file:// or fallback
}

header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json");

/* =====================================================
   PREFLIGHT
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* =====================================================
   ERROR HANDLING (NO HTML OUTPUT)
===================================================== */
error_reporting(E_ALL);
ini_set('display_errors', 0);

/* =====================================================
   METHOD CHECK
===================================================== */
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Method not allowed"
    ]);
    exit;
}

/* =====================================================
   DB
===================================================== */
require_once '../../../config/db.php';

if (!isset($conn) || $conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed"
    ]);
    exit;
}

/* =====================================================
   BASE URLS
===================================================== */
$PRODUCT_IMAGE_URL = "https://indiantribedemo.brandmindz.com/routes/uploads/products/";
$TASTE_ICON_URL    = "https://indiantribedemo.brandmindz.com/routes/uploads/taste_segments/";

/* =====================================================
   FETCH PRODUCTS
===================================================== */
$sql = "
SELECT 
    p.id,
    p.name,
    p.slug,
    p.product_description,
    p.benefits,
    p.how_to_use,
    p.price,
    p.variations,
    p.stock,
    p.status,
    p.is_new_arrival,
    p.is_best_seller,
    p.on_sale,
    p.kids_age,
    p.category_id,
    p.subcategory_id,
    c.name AS category_name
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
ORDER BY p.id DESC
";

$stmt = $conn->prepare($sql);

if (!$stmt || !$stmt->execute()) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Failed to fetch products"
    ]);
    exit;
}

$result = $stmt->get_result();
$products = [];

/* =====================================================
   PROCESS DATA
===================================================== */
while ($row = $result->fetch_assoc()) {

    $product_id = $row['id'];

    /* Variations */
    $row['variations'] = !empty($row['variations'])
        ? json_decode($row['variations'], true)
        : [];

    /* Images */
    $img_stmt = $conn->prepare("
        SELECT image_path, position 
        FROM product_images 
        WHERE product_id = ?
        ORDER BY position ASC
    ");
    $img_stmt->bind_param("i", $product_id);
    $img_stmt->execute();
    $img_res = $img_stmt->get_result();

    $row['images'] = [];
    $row['images_full'] = [];

    while ($img = $img_res->fetch_assoc()) {
        if (!empty($img['image_path'])) {
            $row['images'][] = $img['image_path'];
            $row['images_full'][] = $PRODUCT_IMAGE_URL . $img['image_path'];
        }
    }
    $img_stmt->close();

    /* Taste Segments */
    $ts_stmt = $conn->prepare("
        SELECT id, title, description, icon
        FROM taste_segment
        WHERE product_id = ?
    ");
    $ts_stmt->bind_param("i", $product_id);
    $ts_stmt->execute();
    $ts_res = $ts_stmt->get_result();

    $row['taste_segments'] = [];
    while ($ts = $ts_res->fetch_assoc()) {
        $ts['icon_url'] = $ts['icon']
            ? $TASTE_ICON_URL . $ts['icon']
            : "";
        $row['taste_segments'][] = $ts;
    }
    $ts_stmt->close();

    $products[] = $row;
}

$stmt->close();
$conn->close();

/* =====================================================
   RESPONSE
===================================================== */
echo json_encode([
    "success"  => true,
    "count"    => count($products),
    "products" => $products
]);
