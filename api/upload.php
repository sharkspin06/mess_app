<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../db.php';

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['error' => 'Unauthorized']); exit;
}

$me = (int)$_SESSION['user_id'];
$action = $_POST['action'] ?? 'upload';

if ($action === 'avatar') {
    uploadAvatar($me);
} else {
    uploadFile($me);
}

function uploadAvatar(int $me) {
    if (!isset($_FILES['avatar'])) {
        echo json_encode(['error' => 'No file']); return;
    }
    $file = $_FILES['avatar'];
    $allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!in_array($file['type'], $allowed)) {
        echo json_encode(['error' => 'Only images allowed']); return;
    }
    if ($file['size'] > 5 * 1024 * 1024) {
        echo json_encode(['error' => 'Max 5MB']); return;
    }

    $dir = __DIR__ . '/../uploads/avatars/';
    if (!is_dir($dir)) mkdir($dir, 0755, true);

    $ext  = pathinfo($file['name'], PATHINFO_EXTENSION);
    $name = 'avatar_' . $me . '_' . time() . '.' . $ext;
    $path = $dir . $name;

    if (!move_uploaded_file($file['tmp_name'], $path)) {
        echo json_encode(['error' => 'Upload failed']); return;
    }

    $url = 'uploads/avatars/' . $name;
    $db  = getDB();
    $db->prepare('UPDATE users SET avatar=? WHERE id=?')->execute([$url, $me]);
    echo json_encode(['success' => true, 'url' => $url]);
}

function uploadFile(int $me) {
    if (!isset($_FILES['file'])) {
        echo json_encode(['error' => 'No file']); return;
    }
    $file    = $_FILES['file'];
    $allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf',
                'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

    if (!in_array($file['type'], $allowed)) {
        echo json_encode(['error' => 'File type not allowed']); return;
    }
    if ($file['size'] > 20 * 1024 * 1024) {
        echo json_encode(['error' => 'Max 20MB']); return;
    }

    $dir = __DIR__ . '/../uploads/files/';
    if (!is_dir($dir)) mkdir($dir, 0755, true);

    $ext  = pathinfo($file['name'], PATHINFO_EXTENSION);
    $name = 'file_' . $me . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $path = $dir . $name;

    if (!move_uploaded_file($file['tmp_name'], $path)) {
        echo json_encode(['error' => 'Upload failed']); return;
    }

    $imgTypes = ['jpg','jpeg','png','gif','webp'];
    $type     = in_array(strtolower($ext), $imgTypes) ? 'image' : 'file';
    $url      = 'uploads/files/' . $name;

    echo json_encode(['success' => true, 'url' => $url, 'type' => $type, 'original_name' => $file['name']]);
}
