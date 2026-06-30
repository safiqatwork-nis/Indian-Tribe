<?php
header("Content-Type: application/json");
require_once "../../../config/db.php";

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "message" => "Invalid request method"]);
    exit;
}

$review_id  = intval($_POST['review_id'] ?? 0);
$rating     = intval($_POST['rating'] ?? 0);
$review_text = trim($_POST['review_text'] ?? '');
$status     = $_POST['status'] ?? 'pending';

/* Validation */
if ($review_id <= 0 || $rating < 1 || $rating > 5) {
    echo json_encode(["success" => false, "message" => "Invalid input"]);
    exit;
}

/* Photo upload (optional) */
$photoSql = "";
$params = [];
$types = "";

if (!empty($_FILES['photo']['name'])) {
    $uploadDir = "../../../uploads/reviews/";
    if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);

    $photoName = time() . "_" . basename($_FILES['photo']['name']);
    move_uploaded_file($_FILES['photo']['tmp_name'], $uploadDir . $photoName);

    $photoSql = ", photo = ?";
    $params[] = $photoName;
    $types .= "s";
}

$sql = "
    UPDATE reviews SET
        rating = ?,
        review_text = ?,
        status = ?
        $photoSql
    WHERE id = ?
";

$stmt = $conn->prepare($sql);

$types = "iss" . $types . "i";
$params = array_merge([$rating, $review_text, $status], $params, [$review_id]);

$stmt->bind_param($types, ...$params);
$stmt->execute();
$stmt->close();
$conn->close();

echo json_encode([
    "success" => true,
    "message" => "Review updated successfully"
]);
