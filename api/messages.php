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
    case 'send':    sendMessage($me); break;
    case 'get':     getMessages($me); break;
    case 'inbox':   getInbox($me);    break;
    case 'mark_read': markRead($me);  break;
    default: echo json_encode(['error' => 'Invalid action']);
}

function sendMessage(int $me) {
    $to      = (int)($_POST['to'] ?? 0);
    $content = trim($_POST['content'] ?? '');
    $type    = $_POST['type'] ?? 'text';

    if (!$to || !$content) {
        echo json_encode(['error' => 'Missing fields']); return;
    }

    $db = getDB();
    $stmt = $db->prepare('INSERT INTO messages (sender_id, receiver_id, content, type, status) VALUES (?, ?, ?, ?, "sent")');
    $stmt->execute([$me, $to, $content, $type]);
    $id = $db->lastInsertId();

    $msg = $db->prepare('SELECT m.*, u.username as sender_name, u.avatar as sender_avatar FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.id=?');
    $msg->execute([$id]);
    echo json_encode(['success' => true, 'message' => $msg->fetch()]);
}

function getMessages(int $me) {
    $with      = (int)($_GET['with'] ?? 0);
    $lastId    = (int)($_GET['last_id'] ?? 0);

    if (!$with) { echo json_encode(['error' => 'Missing user']); return; }

    $db = getDB();

    // Mark messages from other person as delivered/read
    $db->prepare("UPDATE messages SET status='read' WHERE sender_id=? AND receiver_id=? AND status!='read'")
       ->execute([$with, $me]);

    $stmt = $db->prepare("
        SELECT m.*, u.username as sender_name, u.avatar as sender_avatar
        FROM messages m
        JOIN users u ON u.id = m.sender_id
        WHERE ((m.sender_id=? AND m.receiver_id=?) OR (m.sender_id=? AND m.receiver_id=?))
          AND m.id > ?
        ORDER BY m.created_at ASC
        LIMIT 100
    ");
    $stmt->execute([$me, $with, $with, $me, $lastId]);
    $messages = $stmt->fetchAll();

    // Fetch contact info
    $user = $db->prepare('SELECT id, username, avatar, status_text, is_online, last_seen FROM users WHERE id=?');
    $user->execute([$with]);

    echo json_encode(['messages' => $messages, 'contact' => $user->fetch()]);
}

function getInbox(int $me) {
    $db = getDB();

    $stmt = $db->prepare("
        SELECT
            u.id, u.username, u.avatar, u.is_online, u.last_seen,
            m.content as last_message, m.type as last_type,
            m.created_at as last_time, m.sender_id as last_sender,
            m.status as last_status,
            (SELECT COUNT(*) FROM messages WHERE sender_id=u.id AND receiver_id=? AND status!='read') as unread
        FROM users u
        JOIN (
            SELECT
                CASE WHEN sender_id=? THEN receiver_id ELSE sender_id END AS other_id,
                MAX(id) as max_id
            FROM messages
            WHERE sender_id=? OR receiver_id=?
            GROUP BY other_id
        ) conv ON conv.other_id = u.id
        JOIN messages m ON m.id = conv.max_id
        ORDER BY m.created_at DESC
    ");
    $stmt->execute([$me, $me, $me, $me]);
    echo json_encode(['conversations' => $stmt->fetchAll()]);
}

function markRead(int $me) {
    $from = (int)($_POST['from'] ?? 0);
    if (!$from) { echo json_encode(['error' => 'Missing from']); return; }
    $db = getDB();
    $db->prepare("UPDATE messages SET status='read' WHERE sender_id=? AND receiver_id=? AND status!='read'")
       ->execute([$from, $me]);
    echo json_encode(['success' => true]);
}
