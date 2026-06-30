<?php
/* =========================================================
   CORS – MUST BE FIRST (BEFORE DB, BEFORE OUTPUT)
========================================================= */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

/*
  Allow:
  - Any localhost port (127.0.0.1:xxxx)
  - Your production domain
*/
if (
    preg_match('/^http:\/\/127\.0\.0\.1:\d+$/', $origin) ||
    $origin === 'https://narpavihoney.brandmindz.com'
) {
    header("Access-Control-Allow-Origin: $origin");
}

header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Credentials: true");
header("Content-Type: application/json");

/* ===============================
   HANDLE PREFLIGHT REQUEST
================================ */
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* ===============================
   LOAD DB (AFTER CORS)
================================ */
require_once '../../../config/db.php';

/* ===============================
   ALLOW ONLY POST
================================ */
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
$title       = trim($_POST['title'] ?? '');
$description = trim($_POST['description'] ?? '');
$published   = isset($_POST['published']) ? intval($_POST['published']) : 0;
$created_at  = $_POST['created_at'] ?? date('Y-m-d');

/* ===============================
   VALIDATION
================================ */
if ($title === '') {
    echo json_encode([
        "success" => false,
        "message" => "Offer title is required"
    ]);
    exit;
}

/* ===============================
   INSERT OFFER
================================ */
$stmt = $conn->prepare("
    INSERT INTO offers
    (title, description, published, created_at)
    VALUES (?, ?, ?, ?)
");

$stmt->bind_param(
    "ssis",
    $title,
    $description,
    $published,
    $created_at
);

if (!$stmt->execute()) {
    echo json_encode([
        "success" => false,
        "message" => $stmt->error
    ]);
    exit;
}

$offer_id = $stmt->insert_id;
$stmt->close();

/* ===============================
   FINAL RESPONSE
================================ */
echo json_encode([
    "success"  => true,
    "message"  => "Offer added successfully",
    "offer_id" => $offer_id
]);

$conn->close();
