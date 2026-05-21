<?php
header('Content-Type: application/json');
require_once '../config/database.php';

$id = $_GET['id'] ?? null;
if ($id) {
    $stmt = $pdo->prepare("SELECT * FROM specialties WHERE id = ?");
    $stmt->execute([$id]);
    echo json_encode($stmt->fetch(PDO::FETCH_ASSOC));
} else {
    $stmt = $pdo->query("SELECT * FROM specialties");
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
}
?>