<?php
session_start();
header('Content-Type: application/json');
require_once '../config/database.php';

$action = $_GET['action'] ?? '';

if ($action === 'register') {
    $data = json_decode(file_get_contents('php://input'), true);
    $email = $data['email'];
    $password = password_hash($data['password'], PASSWORD_DEFAULT);
    $name = $data['name'];
    $role = $data['role'] ?? 'student';

    try {
        $stmt = $pdo->prepare("INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)");
        $stmt->execute([$email, $password, $name, $role]);
        echo json_encode(['success' => true, 'message' => 'Регистрация успешна']);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            echo json_encode(['success' => false, 'message' => 'Этот адрес электронной почты уже занят']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Ошибка регистрации']);
        }
    }
} elseif ($action === 'login') {
    $data = json_decode(file_get_contents('php://input'), true);
    $email = $data['email'];
    $password = $data['password'];

    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user && password_verify($password, $user['password'])) {
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['role'] = $user['role'];
        unset($user['password']);
        echo json_encode(['success' => true, 'role' => $user['role'], 'user' => $user]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Неверный email или пароль']);
    }
} elseif ($action === 'logout') {
    session_destroy();
    echo json_encode(['success' => true]);
} elseif ($action === 'role') {
    if (isset($_SESSION['user_id'])) {
        $stmt = $pdo->prepare("SELECT id, name, email, role, class, company_id FROM users WHERE id = ?");
        $stmt->execute([$_SESSION['user_id']]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        echo json_encode(['role' => $_SESSION['role'], 'user' => $user]);
    } else {
        echo json_encode(['role' => 'guest', 'user' => null]);
    }
}
?>