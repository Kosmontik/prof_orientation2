<?php
session_start();
header('Content-Type: application/json');
require_once '../../config/database.php';

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Forbidden']);
    exit;
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

// Поддержка метода-override: клиент шлёт POST с полем _method
if ($method === 'POST') {
    $rawInput = file_get_contents('php://input');
    $overrideData = json_decode($rawInput, true);
    if (!empty($overrideData['_method'])) {
        $method = strtoupper($overrideData['_method']);
    }
    // Сохраняем декодированные данные чтобы не читать php://input повторно
    $GLOBALS['_INPUT'] = $overrideData;
}

if ($action === 'questions' && $method === 'GET') {
    $level = $_GET['level'] ?? null;
    $specialty_id = $_GET['specialty_id'] ?? null;
    
    $sql = "SELECT * FROM test_questions WHERE 1=1";
    $params = [];
    if ($level !== null) {
        $sql .= " AND level = ?";
        $params[] = $level;
    }
    if ($specialty_id !== null) {
        $sql .= " AND specialty_id = ?";
        $params[] = $specialty_id;
    }
    $sql .= " ORDER BY id DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $questions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($questions as &$q) {
        $optStmt = $pdo->prepare("SELECT * FROM test_options WHERE question_id = ?");
        $optStmt->execute([$q['id']]);
        $q['options'] = $optStmt->fetchAll(PDO::FETCH_ASSOC);
    }
    echo json_encode($questions);
    exit;
}

if ($action === 'question' && $method === 'GET' && isset($_GET['id'])) {
    $id = $_GET['id'];
    $stmt = $pdo->prepare("SELECT * FROM test_questions WHERE id = ?");
    $stmt->execute([$id]);
    $question = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($question) {
        $optStmt = $pdo->prepare("SELECT * FROM test_options WHERE question_id = ?");
        $optStmt->execute([$id]);
        $question['options'] = $optStmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($question);
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'Question not found']);
    }
    exit;
}

if ($action === 'question' && $method === 'POST') {
    $data = $GLOBALS['_INPUT'] ?? json_decode(file_get_contents('php://input'), true);
    if (empty($data['text']) || empty($data['level'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        exit;
    }
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("INSERT INTO test_questions (level, text, specialty_id) VALUES (?, ?, ?)");
        $stmt->execute([$data['level'], $data['text'], $data['specialty_id'] ?? null]);
        $questionId = $pdo->lastInsertId();
        if (!empty($data['options']) && is_array($data['options'])) {
            $optStmt = $pdo->prepare("INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES (?, ?, ?)");
            foreach ($data['options'] as $opt) {
                if (!empty($opt['text'])) {
                    $optStmt->execute([$questionId, $opt['text'], $opt['weight_specialty_id'] ?? null]);
                }
            }
        }
        $pdo->commit();
        echo json_encode(['id' => $questionId, 'success' => true]);
    } catch (Exception $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
    exit;
}

if ($action === 'question' && $method === 'PUT') {
    $data = $GLOBALS['_INPUT'] ?? json_decode(file_get_contents('php://input'), true);
    if (empty($data['id'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Question ID required']);
        exit;
    }
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("UPDATE test_questions SET level = ?, text = ?, specialty_id = ? WHERE id = ?");
        $stmt->execute([$data['level'], $data['text'], $data['specialty_id'] ?? null, $data['id']]);
        $delStmt = $pdo->prepare("DELETE FROM test_options WHERE question_id = ?");
        $delStmt->execute([$data['id']]);
        if (!empty($data['options']) && is_array($data['options'])) {
            $optStmt = $pdo->prepare("INSERT INTO test_options (question_id, text, weight_specialty_id) VALUES (?, ?, ?)");
            foreach ($data['options'] as $opt) {
                if (!empty($opt['text'])) {
                    $optStmt->execute([$data['id'], $opt['text'], $opt['weight_specialty_id'] ?? null]);
                }
            }
        }
        $pdo->commit();
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
    exit;
}

if ($action === 'question' && $method === 'DELETE') {
    $data = $GLOBALS['_INPUT'] ?? [];
    $id = $_GET['id'] ?? $data['id'] ?? null;
    if (!$id) {
        http_response_code(400);
        echo json_encode(['error' => 'Question ID required']);
        exit;
    }
    $stmt = $pdo->prepare("DELETE FROM test_questions WHERE id = ?");
    $stmt->execute([$id]);
    echo json_encode(['success' => true]);
    exit;
}

http_response_code(400);
echo json_encode(['error' => 'Invalid action']);
?>