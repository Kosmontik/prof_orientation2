<?php
session_start();
header('Content-Type: application/json');
require_once '../../config/database.php';

if ($_SESSION['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Forbidden']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        $stmt = $pdo->query("SELECT c.*, s.name as specialty_name FROM colleges c LEFT JOIN specialties s ON c.specialty_id = s.id");
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("INSERT INTO colleges (name, city, address, website, description, specialty_id) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$data['name'], $data['city'] ?? null, $data['address'] ?? null, $data['website'] ?? null, $data['description'] ?? null, $data['specialty_id'] ?? null]);
        echo json_encode(['id' => $pdo->lastInsertId()]);
        break;
    case 'PUT':
        $data = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("UPDATE colleges SET name=?, city=?, address=?, website=?, description=?, specialty_id=? WHERE id=?");
        $stmt->execute([$data['name'], $data['city'] ?? null, $data['address'] ?? null, $data['website'] ?? null, $data['description'] ?? null, $data['specialty_id'] ?? null, $data['id']]);
        echo json_encode(['success' => true]);
        break;
    case 'DELETE':
        $id = $_GET['id'] ?? 0;
        $stmt = $pdo->prepare("DELETE FROM colleges WHERE id=?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true]);
        break;
}
?>