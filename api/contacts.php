<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['error' => 'Unauthorized']); exit;
}

$me     = (int)$_SESSION['user_id'];
$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {
    case 'list':   listContacts($me);  break;
    case 'search': searchUsers($me);   break;
    case 'add':    addContact($me);    break;
    case 'remove': removeContact($me); break;
    case 'profile': getProfile($me);  break;
    case 'update_profile': updateProfile($me); break;
    case 'ping':   pingOnline($me);    break;
    default: echo json_encode(['error' => 'Invalid action']);
}

function listContacts(int $me) {
    $db = getDB();
    $stmt = $db->prepare("
        SELECT u.id, u.username, u.avatar, u.status_text, u.is_online, u.last_seen
        FROM contacts c
        JOIN users u ON u.id = c.contact_id
        WHERE c.user_id = ?
        ORDER BY u.username ASC
    ");
    $stmt->execute([$me]);
    echo json_encode(['contacts' => $stmt->fetchAll()]);
}

function searchUsers(int $me) {
    $q = trim($_GET['q'] ?? '');
    if (strlen($q) < 2) { echo json_encode(['users' => []]); return; }

    $db = getDB();
    $stmt = $db->prepare("
        SELECT u.id, u.username, u.avatar, u.status_text, u.is_online,
               CASE WHEN c.id IS NOT NULL THEN 1 ELSE 0 END as is_contact
        FROM users u
        LEFT JOIN contacts c ON c.user_id=? AND c.contact_id=u.id
        WHERE u.id != ? AND (u.username LIKE ? OR u.email LIKE ?)
        LIMIT 20
    ");
    $like = "%$q%";
    $stmt->execute([$me, $me, $like, $like]);
    echo json_encode(['users' => $stmt->fetchAll()]);
}

function addContact(int $me) {
    $contactId = (int)($_POST['contact_id'] ?? 0);
    if (!$contactId || $contactId === $me) {
        echo json_encode(['error' => 'Invalid contact']); return;
    }
    $db = getDB();
    $check = $db->prepare('SELECT id FROM users WHERE id=?');
    $check->execute([$contactId]);
    if (!$check->fetch()) { echo json_encode(['error' => 'User not found']); return; }

    try {
        $db->prepare('INSERT OR IGNORE INTO contacts (user_id, contact_id) VALUES (?, ?)')->execute([$me, $contactId]);
        $db->prepare('INSERT OR IGNORE INTO contacts (user_id, contact_id) VALUES (?, ?)')->execute([$contactId, $me]);
        echo json_encode(['success' => true]);
    } catch (Exception $e) {
        echo json_encode(['error' => 'Could not add contact']);
    }
}

function removeContact(int $me) {
    $contactId = (int)($_POST['contact_id'] ?? 0);
    $db = getDB();
    $db->prepare('DELETE FROM contacts WHERE user_id=? AND contact_id=?')->execute([$me, $contactId]);
    echo json_encode(['success' => true]);
}

function getProfile(int $me) {
    $userId = (int)($_GET['user_id'] ?? $me);
    $db = getDB();
    $stmt = $db->prepare('SELECT id, username, email, avatar, status_text, is_online, last_seen, created_at FROM users WHERE id=?');
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if (!$user) { echo json_encode(['error' => 'Not found']); return; }
    // Don't expose email for others
    if ($userId !== $me) unset($user['email']);
    echo json_encode(['user' => $user]);
}

function updateProfile(int $me) {
    $db = getDB();
    $status_text = trim($_POST['status_text'] ?? '');
    $username    = trim($_POST['username'] ?? '');

    $fields = [];
    $params = [];

    if ($status_text) { $fields[] = 'status_text=?'; $params[] = $status_text; }
    if ($username) {
        if (!preg_match('/^[a-zA-Z0-9_]{3,20}$/', $username)) {
            echo json_encode(['error' => 'Invalid username']); return;
        }
        $check = $db->prepare('SELECT id FROM users WHERE username=? AND id!=?');
        $check->execute([$username, $me]);
        if ($check->fetch()) { echo json_encode(['error' => 'Username taken']); return; }
        $fields[] = 'username=?'; $params[] = $username;
    }

    if (empty($fields)) { echo json_encode(['error' => 'Nothing to update']); return; }

    $params[] = $me;
    $db->prepare('UPDATE users SET ' . implode(',', $fields) . ' WHERE id=?')->execute($params);
    if ($username) $_SESSION['username'] = $username;
    echo json_encode(['success' => true]);
}

function pingOnline(int $me) {
    $db = getDB();
    $db->prepare('UPDATE users SET is_online=1, last_seen=CURRENT_TIMESTAMP WHERE id=?')->execute([$me]);
    echo json_encode(['success' => true]);
}
