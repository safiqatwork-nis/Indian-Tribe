<?php
// delete_cart_item.php
header("Access-Control-Allow-Origin: *"); 
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../../../config/db.php';

$data = json_decode(file_get_contents("php://input"), true);

if ((!isset($data['id']) && !isset($data['product_id'])) || !isset($data['user_id'])) {
    echo json_encode([
        'success' => false,
        'message' => 'id (or product_id) and user_id are required'
    ]);
    exit;
}

$user_id = intval($data['user_id']);
$id = isset($data['id']) ? intval($data['id']) : null;
$product_id = isset($data['product_id']) ? intval($data['product_id']) : null;

try {
    if ($id) {
        $stmt = $conn->prepare("DELETE FROM cart WHERE id = ? AND user_id = ?");
        $stmt->bind_param("ii", $id, $user_id);
    } else {
        $stmt = $conn->prepare("DELETE FROM cart WHERE product_id = ? AND user_id = ?");
        $stmt->bind_param("ii", $product_id, $user_id);
    }
    
    if (!$stmt) {
        throw new Exception("Prepare failed: " . $conn->error);
    }

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Cart item deleted successfully'
            ]);
        } else {
            echo json_encode([
                'success' => false,
                'message' => 'Cart item not found'
            ]);
        }
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Failed to delete cart item'
        ]);
    }

    $stmt->close();
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error: ' . $e->getMessage()
    ]);
}

$conn->close();
?>
