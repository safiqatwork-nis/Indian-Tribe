<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once "../../../config/db.php";

$user_id = intval($_GET['user_id'] ?? 0);
if ($user_id <= 0) {
    echo json_encode(["success" => false, "message" => "Invalid user"]);
    exit;
}

$sql = "
SELECT
    o.id,
    o.status,
    o.created_at,
    COALESCE(o.billing_name, u.name) AS display_name,
    COUNT(oi.id) AS total_items,
    SUM(oi.price * oi.quantity) AS total_amount
FROM orders o
JOIN users u ON u.id = o.user_id
LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE o.user_id = ?
GROUP BY o.id
ORDER BY o.created_at DESC
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

$orders = [];
$summary = [
  "processing" => 0,
  "completed" => 0,
  "cancelled" => 0,
  "total" => 0
];

while ($row = $result->fetch_assoc()) {
    $summary["total"]++;

    if (isset($summary[$row['status']])) {
        $summary[$row['status']]++;
    }

    $orders[] = [
        "id" => $row['id'],
        "status" => $row['status'],
        "display_name" => $row['display_name'],
        "total_items" => (int)$row['total_items'],
        "total_amount" => number_format($row['total_amount'], 2)
    ];
}

echo json_encode([
    "success" => true,
    "summary" => $summary,
    "orders" => $orders
]);
