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
$action = $_GET['action'] ?? '';

if ($action === 'questions') {
    $level = $_GET['level'] ?? 1;
    $specialtyId = $_GET['specialty_id'] ?? null;

    $sql = "SELECT * FROM test_questions WHERE level = ?";
    $params = [$level];
    if ($specialtyId && $level == 2) {
        $sql .= " AND specialty_id = ?";
        $params[] = $specialtyId;
    }
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $questions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach ($questions as &$q) {
        $optStmt = $pdo->prepare("SELECT * FROM test_options WHERE question_id = ?");
        $optStmt->execute([$q['id']]);
        $q['options'] = $optStmt->fetchAll(PDO::FETCH_ASSOC);
    }
    echo json_encode($questions);
} elseif ($action === 'submit') {
    $data = json_decode(file_get_contents('php://input'), true);
    $answers = $data['answers'];
    $specialtyScores = [];
    foreach ($answers as $qId => $optId) {
        $stmt = $pdo->prepare("SELECT weight_specialty_id FROM test_options WHERE id = ?");
        $stmt->execute([$optId]);
        $weight = $stmt->fetchColumn();
        if ($weight) {
            $specialtyScores[$weight] = ($specialtyScores[$weight] ?? 0) + 1;
        }
    }
    arsort($specialtyScores);
    $topSpecialtyId = key($specialtyScores);
    $stmt = $pdo->prepare("INSERT INTO test_results (user_id, specialty_id, score) VALUES (?, ?, ?)");
    $stmt->execute([$userId, $topSpecialtyId, current($specialtyScores)]);
    echo json_encode(['specialty_id' => $topSpecialtyId]);
} elseif ($action === 'submit_deep') {
    $data = json_decode(file_get_contents('php://input'), true);
    $specialtyId = $data['specialty_id'];
    $stmt = $pdo->prepare("UPDATE test_results SET specialty_id = ? WHERE user_id = ? ORDER BY id DESC LIMIT 1");
    $stmt->execute([$specialtyId, $userId]);
    echo json_encode(['success' => true]);
} elseif ($action === 'recommendations') {
    $stmt = $pdo->prepare("SELECT specialty_id FROM test_results WHERE user_id = ? ORDER BY id DESC LIMIT 1");
    $stmt->execute([$userId]);
    $specialtyId = $stmt->fetchColumn();

    $specialty = $pdo->prepare("SELECT * FROM specialties WHERE id = ?");
    $specialty->execute([$specialtyId]);
    $specialtyData = $specialty->fetch(PDO::FETCH_ASSOC);

    $colleges = $pdo->prepare("SELECT * FROM colleges WHERE specialty_id = ?");
    $colleges->execute([$specialtyId]);
    $collegesData = $colleges->fetchAll(PDO::FETCH_ASSOC);

    $companies = $pdo->prepare("SELECT * FROM companies WHERE specialty_id = ?");
    $companies->execute([$specialtyId]);
    $companiesData = $companies->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'specialty' => $specialtyData,
        'colleges' => $collegesData,
        'companies' => $companiesData
    ]);
} elseif ($action === 'history') {
    $stmt = $pdo->prepare("SELECT tr.*, s.name as specialty_name FROM test_results tr JOIN specialties s ON tr.specialty_id = s.id WHERE tr.user_id = ? ORDER BY tr.id DESC");
    $stmt->execute([$userId]);
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
}
?>