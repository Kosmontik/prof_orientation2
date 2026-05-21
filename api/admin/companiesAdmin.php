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
        $stmt = $pdo->query("SELECT c.*, s.name AS specialty_name FROM companies c LEFT JOIN specialties s ON c.specialty_id = s.id ORDER BY c.id DESC");
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        break;
    case 'POST':
        $data = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("INSERT INTO companies (name, description, logo, city, website, specialty_id) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$data['name'], $data['description'] ?? null, $data['logo'] ?? null, $data['city'] ?? null, $data['website'] ?? null, $data['specialty_id'] ?? null]);
        echo json_encode(['id' => $pdo->lastInsertId()]);
        break;
    case 'PUT':
        $data = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("UPDATE companies SET name=?, description=?, logo=?, city=?, website=?, specialty_id=? WHERE id=?");
        $stmt->execute([$data['name'], $data['description'] ?? null, $data['logo'] ?? null, $data['city'] ?? null, $data['website'] ?? null, $data['specialty_id'] ?? null, $data['id']]);
        echo json_encode(['success' => true]);
        break;
    case 'DELETE':
        $id = $_GET['id'] ?? 0;
        $stmt = $pdo->prepare("DELETE FROM companies WHERE id=?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true]);
        break;
}
?>