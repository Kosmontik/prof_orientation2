<?php
session_start();
header('Content-Type: application/json');
require_once '../config/database.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$raw    = file_get_contents('php://input');
$data   = json_decode($raw, true) ?? [];
$method = strtoupper($data['_method'] ?? $_SERVER['REQUEST_METHOD']);
$id     = $_GET['id'] ?? ($data['id'] ?? 0);

unset($data['_method'], $data['action']);

if ($method === 'GET' && $id) {
    $stmt = $pdo->prepare("
        SELECT c.*, s.name AS specialty_name
        FROM companies c
        LEFT JOIN specialties s ON s.id = c.specialty_id
        WHERE c.id = ?
    ");
    $stmt->execute([$id]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    echo json_encode($row ?: ['error' => 'Not found']);
    exit;
}

if ($method === 'GET') {
    $stmt = $pdo->query("
        SELECT c.*, s.name AS specialty_name
        FROM companies c
        LEFT JOIN specialties s ON s.id = c.specialty_id
        ORDER BY c.name
    ");
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    exit;
}

if ($method === 'PUT') {
    if (empty($data['id'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Company ID required']);
        exit;
    }
    try {
        $stmt = $pdo->prepare("
            UPDATE companies
            SET name=?, description=?, logo=?, city=?, website=?, specialty_id=?
            WHERE id=?
        ");
        $stmt->execute([
            $data['name'],
            $data['description']  ?? null,
            $data['logo']         ?? null,
            $data['city']         ?? null,
            $data['website']      ?? null,
            $data['specialty_id'] ?? null,
            $data['id']
        ]);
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
