<?php
/* ==========================================================
   CORS CONFIGURATION (SUPPORTS null, localhost, live)
========================================================== */

$allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:5503",
    "https://indiantribedemo.brandmindz.com",
    "https://narpavihoney.brandmindz.com"
];

if (isset($_SERVER['HTTP_ORIGIN'])) {

    // DEV only (file://)
    if ($_SERVER['HTTP_ORIGIN'] === 'null') {
        header("Access-Control-Allow-Origin: null");
    }

    // Allowed domains
    elseif (in_array($_SERVER['HTTP_ORIGIN'], $allowedOrigins)) {
        header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
    }
}

header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Max-Age: 86400");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/* ==========================================================
   DB CONNECTION
========================================================== */
require_once '../../../config/db.php';

/* ==========================================================
   METHOD CHECK
========================================================== */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode([
        "success" => false,
        "message" => "Invalid request method"
    ]);
    exit;
}

/* ==========================================================
   COLLECT INPUTS
========================================================== */
$id          = isset($_POST['id']) ? intval($_POST['id']) : 0;
$shop_id     = isset($_POST['shop_id']) ? intval($_POST['shop_id']) : null;
$name        = isset($_POST['name']) ? trim($_POST['name']) : '';
$slug        = isset($_POST['slug']) ? trim($_POST['slug']) : '';
$description = isset($_POST['description']) ? trim($_POST['description']) : null;
$photo       = isset($_POST['photo']) ? trim($_POST['photo']) : null;
$edit        = isset($_POST['edit']) ? $_POST['edit'] : '0';
$delete      = isset($_POST['delete']) ? $_POST['delete'] : '0';

/* ==========================================================
   SLUG AUTO GENERATION
========================================================== */
function makeSlug($string) {
    $slug = strtolower($string);
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    return trim($slug, '-');
}

if ($slug === '' && $name !== '') {
    $slug = makeSlug($name);
}

/* ==========================================================
   MAIN LOGIC
========================================================== */
try {

    /* ========================
       DELETE MODE
    ======================== */
    if ($delete === '1') {

        if ($id === 0) {
            echo json_encode([
                "success" => false,
                "message" => "Category ID is required for deletion"
            ]);
            exit;
        }

        // Delete subcategories first (safety)
        $stmtSub = $conn->prepare(
            "DELETE FROM subcategories WHERE category_id = ?"
        );
        if ($stmtSub) {
            $stmtSub->bind_param("i", $id);
            $stmtSub->execute();
            $stmtSub->close();
        }

        // Delete category
        $stmt = $conn->prepare(
            "DELETE FROM categories WHERE id = ?"
        );
        $stmt->bind_param("i", $id);
        $stmt->execute();

        echo json_encode([
            "success" => $stmt->affected_rows > 0,
            "message" => $stmt->affected_rows > 0
                ? "Category deleted successfully"
                : "Category not found"
        ]);

        $stmt->close();
        $conn->close();
        exit;
    }

    /* ========================
       EDIT MODE
    ======================== */
    if ($edit === '1') {

        if ($id === 0 || $name === '') {
            echo json_encode([
                "success" => false,
                "message" => "Category ID and name are required"
            ]);
            exit;
        }

        $stmt = $conn->prepare(
            "UPDATE categories 
             SET name = ?, slug = ?, description = ?, photo = ?
             WHERE id = ?"
        );

        $stmt->bind_param(
            "ssssi",
            $name,
            $slug,
            $description,
            $photo,
            $id
        );

        $stmt->execute();

        echo json_encode([
            "success" => true,
            "message" => "Category updated successfully"
        ]);

        $stmt->close();
        $conn->close();
        exit;
    }

    /* ========================
       ADD MODE
    ======================== */
    if ($name === '') {
        echo json_encode([
            "success" => false,
            "message" => "Category name is required"
        ]);
        exit;
    }

    // Insert with shop_id
    if ($shop_id !== null && $shop_id > 0) {

        $stmt = $conn->prepare(
            "INSERT INTO categories (shop_id, name, slug, description, photo)
             VALUES (?, ?, ?, ?, ?)"
        );

        $stmt->bind_param(
            "issss",
            $shop_id,
            $name,
            $slug,
            $description,
            $photo
        );

    } 
    // Insert without shop_id
    else {

        $stmt = $conn->prepare(
            "INSERT INTO categories (name, slug, description, photo)
             VALUES (?, ?, ?, ?)"
        );

        $stmt->bind_param(
            "ssss",
            $name,
            $slug,
            $description,
            $photo
        );
    }

    $stmt->execute();

    echo json_encode([
        "success" => true,
        "message" => "Category added successfully",
        "category_id" => $stmt->insert_id,
        "slug" => $slug
    ]);

    $stmt->close();
    $conn->close();
    exit;

} catch (Exception $e) {

    echo json_encode([
        "success" => false,
        "message" => "Server error: " . $e->getMessage()
    ]);

    $conn->close();
    exit;
}
