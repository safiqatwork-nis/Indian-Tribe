<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

require_once "../../../config/db.php";

$user_id = intval($_GET['user_id'] ?? 0);
$product_id = intval($_GET['product_id'] ?? 0);

if ($user_id <= 0 || $product_id <= 0) {
    echo json_encode(["success" => false, "message" => "Invalid parameters"]);
    exit;
}

$sql = "
    SELECT o.id 
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    WHERE o.user_id = ? 
      AND oi.product_id = ? 
      AND o.status = 'completed'
    LIMIT 1
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("ii", $user_id, $product_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    echo json_encode(["success" => true, "is_purchased" => true]);
} else {
    echo json_encode(["success" => true, "is_purchased" => false, "message" => "You must purchase this product and have it delivered to write a review."]);
}

$stmt->close();
$conn->close();
?>
