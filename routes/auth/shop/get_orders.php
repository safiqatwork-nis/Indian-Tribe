<?php
/* =====================================================
   ERROR HANDLING (Prevent HTML output)
===================================================== */
error_reporting(0);
ini_set('display_errors', 0);

/* =====================================================
   CORS HEADERS (MUST BE FIRST)
===================================================== */
header('Access-Control-Allow-Origin: *'); // change to domain in production
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Max-Age: 86400');
header('Content-Type: application/json');

/* =====================================================
   PREFLIGHT REQUEST
===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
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
   DB CONNECTION
===================================================== */
require_once '../../../config/db.php';

if (!$conn) {
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed"
    ]);
    exit;
}

/* =====================================================
   FETCH ALL ORDERS (NO shop_id, NO user_id)
===================================================== */
$order_stmt = $conn->prepare("
    SELECT 
        o.id AS order_id,
        o.total_amount,
        o.status,
        o.created_at,
        o.address1,
        o.address2,
        o.city,
        o.state,
        o.phone,
        o.pincode,
        o.landmark,
        u.name AS customer_name,
        u.email AS customer_email
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
    ORDER BY o.created_at DESC
");

if (!$order_stmt || !$order_stmt->execute()) {
    echo json_encode([
        "success" => false,
        "message" => "Failed to fetch orders"
    ]);
    exit;
}

$order_result = $order_stmt->get_result();

/* =====================================================
   PROCESS ORDERS
===================================================== */
$orders = [];

while ($order = $order_result->fetch_assoc()) {

    $order_id = $order['order_id'];

    /* ---------- FETCH ORDER ITEMS ---------- */
    $items_stmt = $conn->prepare("
        SELECT 
            oi.product_id,
            oi.quantity,
            oi.price,
            p.name AS product_name,
            p.slug
        FROM order_items oi
        INNER JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
    ");

    $items = [];
    $items_count = 0;

    if ($items_stmt) {
        $items_stmt->bind_param("i", $order_id);
        if ($items_stmt->execute()) {
            $items_result = $items_stmt->get_result();
            while ($item = $items_result->fetch_assoc()) {
                $items[] = $item;
                $items_count += (int)$item['quantity'];
            }
        }
        $items_stmt->close();
    }

    $order['items'] = $items;
    $order['items_count'] = $items_count;

    $orders[] = $order;
}

/* =====================================================
   FINAL RESPONSE
===================================================== */
if (!empty($orders)) {
    echo json_encode([
        "success" => true,
        "count"   => count($orders),
        "orders"  => $orders
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "No orders found"
    ]);
}

$order_stmt->close();
$conn->close();
