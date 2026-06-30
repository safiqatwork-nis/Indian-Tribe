<?php
require_once '../../../config/db.php';

// ==================================================
// STRONG CORS HANDLING (IMPORTANT)
// ==================================================
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (
    $origin === 'null' ||
    strpos($origin, 'localhost') !== false ||
    strpos($origin, '127.0.0.1') !== false ||
    strpos($origin, 'brandmindz.com') !== false
) {
    header("Access-Control-Allow-Origin: " . ($origin === '' ? '*' : $origin));
} else {
    header("Access-Control-Allow-Origin: *");
}

header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Max-Age: 86400");
header("Content-Type: application/json");

// ==================================================
// HANDLE PREFLIGHT REQUEST
// ==================================================
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ==================================================
// ALLOW ONLY POST
// ==================================================
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "Only POST method allowed"
    ]);
    exit;
}

try {
    // ==================================================
    // READ JSON INPUT
    // ==================================================
    $raw = file_get_contents("php://input");
    $data = json_decode($raw, true);

    if (!$data) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON input"
        ]);
        exit;
    }

    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';

    // ==================================================
    // VALIDATION
    // ==================================================
    if (!$email || !$password) {
        echo json_encode([
            "success" => false,
            "message" => "Email and password are required"
        ]);
        exit;
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid email format"
        ]);
        exit;
    }

    // ==================================================
    // FETCH USER (ROLE = user)
// ==================================================
    $stmt = $conn->prepare("
        SELECT id, name, email, password_hash, is_verified, role
        FROM users
        WHERE email = ? AND role = 'user'
        LIMIT 1
    ");

    if (!$stmt) {
        throw new Exception("Prepare failed");
    }

    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password"
        ]);
        exit;
    }

    $user = $result->fetch_assoc();
    $stmt->close();

    // ==================================================
    // VERIFY PASSWORD
    // ==================================================
    if (!password_verify($password, $user['password_hash'])) {
        echo json_encode([
            "success" => false,
            "message" => "Invalid email or password"
        ]);
        exit;
    }

    // ==================================================
    // CHECK VERIFIED STATUS
    // ==================================================
    if ((int)$user['is_verified'] !== 1) {
        echo json_encode([
            "success" => false,
            "message" => "Account not verified"
        ]);
        exit;
    }

    // ==================================================
    // SUCCESS RESPONSE
    // ==================================================
    echo json_encode([
        "success" => true,
        "message" => "Login successful",
        "user" => [
            "id" => (int)$user['id'],
            "name" => $user['name'],
            "email" => $user['email'],
            "role" => $user['role']
        ]
    ]);
    exit;

} catch (Exception $e) {
    error_log("User login error: " . $e->getMessage());

    echo json_encode([
        "success" => false,
        "message" => "Login failed. Please try again later."
    ]);
} finally {
    if (isset($conn)) {
        $conn->close();
    }
}
