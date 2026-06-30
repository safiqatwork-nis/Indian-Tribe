<?php
require_once '../../../config/db.php';

/* ===============================
   CORS
================================ */
header('Access-Control-Allow-Origin: http://127.0.0.1:5500');
header('Access-Control-Allow-Origin: http://127.0.0.1:5503');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method"
    ]);
    exit;
}

/* ===============================
   INPUTS
================================ */
$offers_id  = intval($_POST['offers_id'] ?? 0);
$product_id = intval($_POST['product_id'] ?? 0);
$off_per    = trim($_POST['off_per'] ?? '');
$off_price  = intval($_POST['off_price'] ?? 0);

/* ===============================
   VALIDATE REQUIRED FIELDS
================================ */
if ($offers_id <= 0) {
    echo json_encode([
        "success" => false,
        "message" => "Offer ID is required"
    ]);
    exit;
}

if ($product_id <= 0) {
    echo json_encode([
        "success" => false,
        "message" => "Product ID is required"
    ]);
    exit;
}

/* ===============================
   VALIDATE DISCOUNT DATA
================================ */
if ($off_per === '' && $off_price <= 0) {
    echo json_encode([
        "success" => false,
        "message" => "Either discount percentage or offer price is required"
    ]);
    exit;
}

/* ===============================
   INSERT OFFER HISTORY
================================ */
$stmt = $conn->prepare("
    INSERT INTO offers_history
    (offers_id, product_id, off_per, off_price)
    VALUES (?, ?, ?, ?)
");

$stmt->bind_param(
    "iisi",
    $offers_id,
    $product_id,
    $off_per,
    $off_price
);

if (!$stmt->execute()) {
    echo json_encode([
        "success" => false,
        "message" => $stmt->error
    ]);
    exit;
}

$off_his_id = $stmt->insert_id;
$stmt->close();

/* ===============================
   FINAL RESPONSE
================================ */
echo json_encode([
    "success"     => true,
    "message"     => "Offer history added successfully",
    "off_his_id"  => $off_his_id
]);

$conn->close();
