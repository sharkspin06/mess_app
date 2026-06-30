<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {
    case 'register':
        register();
        break;
    case 'login':
        login();
        break;
    case 'logout':
        logout();
        break;
    case 'check':
        echo json_encode(['loggedIn' => isset($_SESSION['user_id']), 'user_id' => $_SESSION['user_id'] ?? null]);
        break;
    default:
        echo json_encode(['error' => 'Invalid action']);
}

function register() {
    $username = trim($_POST['username'] ?? '');
    $email    = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';

    if (!$username || !$email || !$password) {
        echo json_encode(['error' => 'All fields required']); return;
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(['error' => 'Invalid email']); return;
    }
    if (strlen($password) < 6) {
        echo json_encode(['error' => 'Password must be at least 6 characters']); return;
    }
    if (!preg_match('/^[a-zA-Z0-9_]{3,20}$/', $username)) {
        echo json_encode(['error' => 'Username: 3-20 chars, letters/numbers/underscore only']); return;
    }

    $db = getDB();
    $existing = $db->prepare('SELECT id FROM users WHERE email=? OR username=?');
    $existing->execute([$email, $username]);
    if ($existing->fetch()) {
        echo json_encode(['error' => 'Username or email already taken']); return;
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $db->prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)');
    $stmt->execute([$username, $email, $hash]);
    $userId = $db->lastInsertId();

    $_SESSION['user_id'] = $userId;
    $_SESSION['username'] = $username;
    echo json_encode(['success' => true, 'user_id' => $userId, 'username' => $username]);
}

function login() {
    $identifier = trim($_POST['identifier'] ?? '');
    $password   = $_POST['password'] ?? '';

    if (!$identifier || !$password) {
        echo json_encode(['error' => 'All fields required']); return;
    }

    $db = getDB();
    $stmt = $db->prepare('SELECT * FROM users WHERE email=? OR username=?');
    $stmt->execute([$identifier, $identifier]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        echo json_encode(['error' => 'Invalid credentials']); return;
    }

    $db->prepare('UPDATE users SET is_online=1, last_seen=CURRENT_TIMESTAMP WHERE id=?')->execute([$user['id']]);

    $_SESSION['user_id'] = $user['id'];
    $_SESSION['username'] = $user['username'];
    echo json_encode(['success' => true, 'user_id' => $user['id'], 'username' => $user['username']]);
}

function logout() {
    if (isset($_SESSION['user_id'])) {
        $db = getDB();
        $db->prepare('UPDATE users SET is_online=0, last_seen=CURRENT_TIMESTAMP WHERE id=?')->execute([$_SESSION['user_id']]);
    }
    session_destroy();
    echo json_encode(['success' => true]);
}
