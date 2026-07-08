<?php
date_default_timezone_set('Asia/Kolkata');

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

require_once '../../config/db.php';

$sql = "SELECT b.*, p.name AS product_name 
        FROM b2b_enq b 
        LEFT JOIN products p ON b.product_id = p.id 
        ORDER BY b.id DESC";
$result = $conn->query($sql);

$enquiries = [];

if ($result) {
    while ($row = $result->fetch_assoc()) {
        $enquiries[] = $row;
    }
}

echo json_encode([
    "success" => true,
    "data" => $enquiries
]);

$conn->close();
?>
