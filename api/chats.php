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
$role   = $_SESSION['role'];
$action = $_GET['action'] ?? '';

if ($action === 'list') {
    if ($role === 'student') {
        $stmt = $pdo->prepare("
            SELECT c.id,
                   c.company_rep_id,
                   u.name        AS rep_name,
                   u.email       AS rep_email,
                   comp.name     AS company_name,
                   c.created_at,
                   (SELECT message FROM messages
                    WHERE chat_id = c.id
                    ORDER BY created_at DESC LIMIT 1) AS last_message
            FROM chats c
            JOIN users u    ON c.company_rep_id = u.id
            LEFT JOIN companies comp ON u.company_id = comp.id
            WHERE c.student_id = ?
            ORDER BY c.created_at DESC
        ");
        $stmt->execute([$userId]);
    } elseif ($role === 'company_rep') {
        $stmt = $pdo->prepare("
            SELECT c.id,
                   c.student_id,
                   u.name  AS student_name,
                   u.email AS student_email,
                   u.class AS student_class,
                   c.created_at,
                   (SELECT message FROM messages
                    WHERE chat_id = c.id
                    ORDER BY created_at DESC LIMIT 1) AS last_message
            FROM chats c
            JOIN users u ON c.student_id = u.id
            WHERE c.company_rep_id = ?
            ORDER BY c.created_at DESC
        ");
        $stmt->execute([$userId]);
    } else {
        echo json_encode([]);
        exit;
    }
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));


} elseif ($action === 'messages') {
    $chatId = intval($_GET['chat_id'] ?? 0);
    if (!$chatId) { echo json_encode([]); exit; }

    // Проверяем, что пользователь участник чата
    $check = $pdo->prepare("SELECT id FROM chats WHERE id = ? AND (student_id = ? OR company_rep_id = ?)");
    $check->execute([$chatId, $userId, $userId]);
    if (!$check->fetch()) {
        http_response_code(403);
        echo json_encode(['error' => 'Forbidden']);
        exit;
    }

    $stmt = $pdo->prepare("
        SELECT m.*, u.name AS sender_name
        FROM messages m
        JOIN users u ON m.sender_id = u.id
        WHERE m.chat_id = ?
        ORDER BY m.created_at ASC
    ");
    $stmt->execute([$chatId]);
    echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));


} elseif ($action === 'send') {
    $data    = json_decode(file_get_contents('php://input'), true);
    $chatId  = intval($data['chat_id'] ?? 0);
    $message = trim($data['message'] ?? '');

    if (!$chatId || $message === '') {
        http_response_code(400);
        echo json_encode(['error' => 'chat_id and message required']);
        exit;
    }


    $check = $pdo->prepare("SELECT id FROM chats WHERE id = ? AND (student_id = ? OR company_rep_id = ?)");
    $check->execute([$chatId, $userId, $userId]);
    if (!$check->fetch()) {
        http_response_code(403);
        echo json_encode(['error' => 'Forbidden']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO messages (chat_id, sender_id, message) VALUES (?, ?, ?)");
    $stmt->execute([$chatId, $userId, $message]);
    echo json_encode(['success' => true, 'message_id' => $pdo->lastInsertId()]);


} elseif ($action === 'create') {
    $data         = json_decode(file_get_contents('php://input'), true);
    $studentId    = intval($data['student_id']    ?? 0);
    $companyRepId = intval($data['company_rep_id'] ?? 0);

    if (!$studentId || !$companyRepId) {
        http_response_code(400);
        echo json_encode(['error' => 'student_id and company_rep_id required']);
        exit;
    }


    $stmt = $pdo->prepare("SELECT id FROM chats WHERE student_id = ? AND company_rep_id = ?");
    $stmt->execute([$studentId, $companyRepId]);
    $chat = $stmt->fetch();

    if ($chat) {
        echo json_encode(['chat_id' => $chat['id'], 'is_new' => false]);
        exit;
    }


    $stmt = $pdo->prepare("INSERT INTO chats (student_id, company_rep_id) VALUES (?, ?)");
    $stmt->execute([$studentId, $companyRepId]);
    $chatId = $pdo->lastInsertId();


    $stmtStudent = $pdo->prepare("SELECT name FROM users WHERE id = ?");
    $stmtStudent->execute([$studentId]);
    $student = $stmtStudent->fetch(PDO::FETCH_ASSOC);
    $studentName = $student ? $student['name'] : 'вас';

    $stmtRep = $pdo->prepare("
        SELECT u.name AS rep_name, c.name AS company_name
        FROM users u
        LEFT JOIN companies c ON u.company_id = c.id
        WHERE u.id = ?
    ");
    $stmtRep->execute([$companyRepId]);
    $rep = $stmtRep->fetch(PDO::FETCH_ASSOC);
    $repName     = $rep ? $rep['rep_name']     : 'Представитель';
    $companyName = $rep ? ($rep['company_name'] ?? 'нашей компании') : 'нашей компании';

    $greeting = "Добрый день, {$studentName}! Меня зовут {$repName}, я представитель компании «{$companyName}». "
              . "Рад(а) приветствовать вас! Вы прошли наш тест по профориентации — это здорово. "
              . "Готов(а) ответить на ваши вопросы о профессии и возможностях в нашей компании. Чем могу помочь?";

    $stmtMsg = $pdo->prepare("INSERT INTO messages (chat_id, sender_id, message) VALUES (?, ?, ?)");
    $stmtMsg->execute([$chatId, $companyRepId, $greeting]);

    echo json_encode(['chat_id' => $chatId, 'is_new' => true]);


} elseif ($action === 'find_by_company') {
    if ($role !== 'student') {
        http_response_code(403);
        echo json_encode(['error' => 'Only students can use this action']);
        exit;
    }

    $companyId = intval($_GET['company_id'] ?? 0);
    if (!$companyId) {
        http_response_code(400);
        echo json_encode(['error' => 'company_id required']);
        exit;
    }


    $stmtRep = $pdo->prepare("SELECT id FROM users WHERE company_id = ? AND role = 'company_rep' LIMIT 1");
    $stmtRep->execute([$companyId]);
    $rep = $stmtRep->fetch(PDO::FETCH_ASSOC);

    if (!$rep) {
        http_response_code(404);
        echo json_encode(['error' => 'No representative found for this company']);
        exit;
    }

    $companyRepId = $rep['id'];


    $stmtExist = $pdo->prepare("SELECT id FROM chats WHERE student_id = ? AND company_rep_id = ?");
    $stmtExist->execute([$userId, $companyRepId]);
    $existingChat = $stmtExist->fetch();

    if ($existingChat) {
        echo json_encode(['chat_id' => $existingChat['id'], 'is_new' => false]);
        exit;
    }


    $stmtInsert = $pdo->prepare("INSERT INTO chats (student_id, company_rep_id) VALUES (?, ?)");
    $stmtInsert->execute([$userId, $companyRepId]);
    $chatId = $pdo->lastInsertId();


    $stmtStudent = $pdo->prepare("SELECT name FROM users WHERE id = ?");
    $stmtStudent->execute([$userId]);
    $student     = $stmtStudent->fetch(PDO::FETCH_ASSOC);
    $studentName = $student ? $student['name'] : 'вас';

    $stmtRepInfo = $pdo->prepare("
        SELECT u.name AS rep_name, c.name AS company_name
        FROM users u
        LEFT JOIN companies c ON u.company_id = c.id
        WHERE u.id = ?
    ");
    $stmtRepInfo->execute([$companyRepId]);
    $repInfo     = $stmtRepInfo->fetch(PDO::FETCH_ASSOC);
    $repName     = $repInfo ? $repInfo['rep_name']     : 'Представитель';
    $companyName = $repInfo ? ($repInfo['company_name'] ?? 'нашей компании') : 'нашей компании';

    $greeting = "Добрый день, {$studentName}! Меня зовут {$repName}, я представитель компании «{$companyName}». "
              . "Рад(а) приветствовать вас! Вы прошли наш тест по профориентации — это здорово. "
              . "Готов(а) ответить на ваши вопросы о профессии и возможностях в нашей компании. Чем могу помочь?";

    $stmtMsg = $pdo->prepare("INSERT INTO messages (chat_id, sender_id, message) VALUES (?, ?, ?)");
    $stmtMsg->execute([$chatId, $companyRepId, $greeting]);

    echo json_encode(['chat_id' => $chatId, 'is_new' => true]);

} else {
    http_response_code(400);
    echo json_encode(['error' => 'Unknown action']);
}
?>
