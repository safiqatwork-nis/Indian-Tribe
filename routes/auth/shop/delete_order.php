<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once "../../../config/db.php";

// Accept both JSON body and FormData
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';

if (strpos($contentType, 'application/json') !== false) {
    $data = json_decode(file_get_contents("php://input"), true);
    $order_id = $data['order_id'] ?? null;
} else {
    // FormData / URL-encoded
    $order_id = $_POST['order_id'] ?? null;
}

if (!$order_id) {
    echo json_encode(["success" => false, "message" => "Missing order_id"]);
    exit;
}

$order_id = intval($order_id);

$conn->begin_transaction();

try {
    // 1️⃣ Delete order items first (foreign key constraint)
    $delItems = $conn->prepare("DELETE FROM order_items WHERE order_id = ?");
    $delItems->bind_param("i", $order_id);
    $delItems->execute();

    // 2️⃣ Delete the order from orders table
    // Some IDs might be stored in 'id' or 'order_id' column, checking both for robustness
    $delOrder = $conn->prepare("DELETE FROM orders WHERE id = ? OR order_id = ?");
    $delOrder->bind_param("ii", $order_id, $order_id);
    $delOrder->execute();

    if ($delOrder->affected_rows > 0) {
        $conn->commit();
        echo json_encode([
            "success"  => true,
            "message"  => "Order #$order_id deleted successfully",
            "order_id" => $order_id
        ]);
    } else {
        throw new Exception("No order found with ID $order_id");
    }

} catch (Exception $e) {
    $conn->rollback();
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}

$conn->close();
?>
