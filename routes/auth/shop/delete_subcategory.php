<?php
require_once "../../../config/db.php"; 

$id = $_POST['id'] ?? null;
$response = ["success" => false];

if (!$id) {
    $response["message"] = "Missing id";
    echo json_encode($response);
    exit;
}

// Check if any product uses this subcategory
$check = $conn->prepare("SELECT id FROM products WHERE subcategory_id=? LIMIT 1");
$check->bind_param("i", $id);
$check->execute();
$res = $check->get_result();

if ($res->num_rows > 0) {
    $response["message"] = "Cannot delete — products exist under this subcategory";
    echo json_encode($response);
    exit;
}

$sql = "DELETE FROM subcategories WHERE id=?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $id);

if ($stmt->execute()) {
    $response["success"] = true;
    $response["message"] = "Subcategory deleted";
} else {
    $response["message"] = "Database error";
}

echo json_encode($response);
?>
