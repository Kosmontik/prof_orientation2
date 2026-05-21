<?php
session_start();
header('Content-Type: application/json');
require_once '../config/database.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$userId = $_SESSION['user_id'];

$raw  = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON body']);
    exit;
}

unset($data['_method'], $data['action']);

$fields = [];
$params = [];

if (!empty($data['name'])) {
    $fields[] = "name = ?";
    $params[] = trim($data['name']);
}
if (!empty($data['email'])) {
    $fields[] = "email = ?";
    $params[] = trim($data['email']);
}
if (array_key_exists('class', $data)) {
    $fields[] = "`class` = ?";
    $params[] = $data['class'];
}
if (array_key_exists('position', $data)) {
    $fields[] = "position = ?";
    $params[] = $data['position'];
}
if (array_key_exists('phone', $data)) {
    $fields[] = "phone = ?";
    $params[] = $data['phone'];
}
if (!empty($data['password'])) {
    $fields[] = "password = ?";
    $params[] = password_hash($data['password'], PASSWORD_DEFAULT);
}

if (empty($fields)) {
    echo json_encode(['error' => 'No fields to update']);
    exit;
}

$params[] = $userId;
$sql = "UPDATE users SET " . implode(', ', $fields) . " WHERE id = ?";

try {
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $stmt2 = $pdo->prepare(
        "SELECT id, name, email, role, `class`, position, phone, company_id FROM users WHERE id = ?"
    );
    $stmt2->execute([$userId]);
    $user = $stmt2->fetch(PDO::FETCH_ASSOC);

    echo json_encode(['success' => true, 'user' => $user]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
?>
