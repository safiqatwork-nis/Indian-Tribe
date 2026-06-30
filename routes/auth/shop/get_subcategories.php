<?php
/* =====================================================
   ERROR HANDLING
===================================================== */
error_reporting(0);
ini_set('display_errors', 0);

/* =====================================================
   CORS HEADERS (MUST BE FIRST)
===================================================== */
header('Access-Control-Allow-Origin: *'); // use specific domain in production
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Max-Age: 86400');
header('Content-Type: application/json');

/* =====================================================
   HANDLE PREFLIGHT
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
require_once "../../../config/db.php";

$shop_id     = isset($_GET['shop_id']) ? intval($_GET['shop_id']) : null;
$category_id = isset($_GET['category_id']) ? intval($_GET['category_id']) : null;

try {

    if ($shop_id && $category_id) {
        // Filter by shop + category
        $stmt = $conn->prepare("
            SELECT id, name, slug, category_id
            FROM subcategories
            WHERE shop_id = ? AND category_id = ?
            ORDER BY name ASC
        ");
        $stmt->bind_param("ii", $shop_id, $category_id);

    } elseif ($category_id) {
        // Filter only by category
        $stmt = $conn->prepare("
            SELECT id, name, slug, category_id
            FROM subcategories
            WHERE category_id = ?
            ORDER BY name ASC
        ");
        $stmt->bind_param("i", $category_id);

    } elseif ($shop_id) {
        // Filter only by shop
        $stmt = $conn->prepare("
            SELECT id, name, slug, category_id
            FROM subcategories
            WHERE shop_id = ?
            ORDER BY name ASC
        ");
        $stmt->bind_param("i", $shop_id);

    } else {
        // No filter → return all subcategories
        $stmt = $conn->prepare("
            SELECT id, name, slug, category_id
            FROM subcategories
            ORDER BY name ASC
        ");
    }

    if (!$stmt || !$stmt->execute()) {
        echo json_encode([
            "success" => false,
            "message" => "Query failed"
        ]);
        exit;
    }

    $result = $stmt->get_result();

    $subcategories = [];
    while ($row = $result->fetch_assoc()) {
        $subcategories[] = $row;
    }

    echo json_encode([
        "success" => true,
        "count" => count($subcategories),
        "subcategories" => $subcategories
    ]);

    $stmt->close();

} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);
}

$conn->close();
