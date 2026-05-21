<?php
session_start();
header('Content-Type: application/json');
require_once '../../config/database.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$stmtRole = $pdo->prepare("SELECT role FROM users WHERE id = ?");
$stmtRole->execute([$_SESSION['user_id']]);
$currentUser = $stmtRole->fetch(PDO::FETCH_ASSOC);
if (!$currentUser || $currentUser['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Forbidden']);
    exit;
}

$raw  = file_get_contents('php://input');
$data = json_decode($raw, true) ?? [];
$method = strtoupper($data['_method'] ?? $_SERVER['REQUEST_METHOD']);
$id     = $_GET['id'] ?? ($data['id'] ?? null);

unset($data['_method']);

if ($method === 'GET') {
    $stmt = $pdo->query("
        SELECT u.id, u.name, u.email, u.role, u.`class`, u.position, u.phone, u.company_id,
               c.name AS company_name
        FROM users u
        LEFT JOIN companies c ON c.id = u.company_id
        ORDER BY u.id
    ");
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    exit;
}

if ($method === 'POST') {
    if (empty($data['name']) || empty($data['email']) || empty($data['password'])) {
        http_response_code(400);
        echo json_encode(['error' => 'name, email и password обязательны']);
        exit;
    }


    $chk = $pdo->prepare("SELECT id FROM users WHERE email = ?");
    $chk->execute([trim($data['email'])]);
    if ($chk->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'Пользователь с таким email уже существует']);
        exit;
    }

    try {
        $stmt = $pdo->prepare("
            INSERT INTO users (name, email, password, role, `class`, position, phone, company_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            trim($data['name']),
            trim($data['email']),
            password_hash($data['password'], PASSWORD_DEFAULT),
            $data['role']       ?? 'student',
            $data['class']      ?? null,
            $data['position']   ?? null,
            $data['phone']      ?? null,
            $data['company_id'] ?? null,
        ]);
        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
    exit;
}

if ($method === 'PUT') {
    if (!$id) {
        http_response_code(400);
        echo json_encode(['error' => 'ID пользователя обязателен']);
        exit;
    }


    if (!empty($data['email'])) {
        $chk = $pdo->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
        $chk->execute([trim($data['email']), $id]);
        if ($chk->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Пользователь с таким email уже существует']);
            exit;
        }
    }

    $fields = [];
    $params = [];

    if (!empty($data['name']))  { $fields[] = "name = ?";       $params[] = trim($data['name']); }
    if (!empty($data['email'])) { $fields[] = "email = ?";      $params[] = trim($data['email']); }
    if (!empty($data['role']))  { $fields[] = "role = ?";       $params[] = $data['role']; }
    if (array_key_exists('class', $data))      { $fields[] = "`class` = ?";    $params[] = $data['class']; }
    if (array_key_exists('position', $data))   { $fields[] = "position = ?";   $params[] = $data['position']; }
    if (array_key_exists('phone', $data))      { $fields[] = "phone = ?";      $params[] = $data['phone']; }
    if (array_key_exists('company_id', $data)) { $fields[] = "company_id = ?"; $params[] = $data['company_id'] ?: null; }
    if (!empty($data['password'])) {
        $fields[] = "password = ?";
        $params[] = password_hash($data['password'], PASSWORD_DEFAULT);
    }

    if (empty($fields)) {
        echo json_encode(['error' => 'Нет полей для обновления']);
        exit;
    }

    $params[] = $id;
    try {
        $stmt = $pdo->prepare("UPDATE users SET " . implode(', ', $fields) . " WHERE id = ?");
        $stmt->execute($params);
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
    exit;
}


if ($method === 'DELETE') {
    if (!$id) {
        http_response_code(400);
        echo json_encode(['error' => 'ID пользователя обязателен']);
        exit;
    }

    if ($id == $_SESSION['user_id']) {
        http_response_code(400);
        echo json_encode(['error' => 'Нельзя удалить собственный аккаунт']);
        exit;
    }
    try {
        $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
?>
