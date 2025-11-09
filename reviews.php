<?php

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/config.php';

define('UPLOAD_DIR', __DIR__ . '/uploads/');

if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);

define('MAX_FILE_SIZE', 5 * 1024 * 1024);

$allowedMime = ['image/jpeg', 'image/png', 'image/gif'];

$action = $_GET['action'] ?? null;

function jsonResponse($data, int $code = 200) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function getJsonInput(): array {
    $input = file_get_contents('php://input');
    return $input ? json_decode($input, true) : [];
}

if ($action === 'reviews_list') {
    $sql = "SELECT r.*, GROUP_CONCAT(c.name SEPARATOR ', ') AS categories
            FROM reviews r
            LEFT JOIN review_category rc ON r.id = rc.review_id
            LEFT JOIN categories c ON rc.category_id = c.id
            GROUP BY r.id
            ORDER BY r.created_at DESC";
    $stmt = $pdo->query($sql);
    $reviews = $stmt->fetchAll();
    jsonResponse(['reviews' => $reviews]);
}

if ($action === 'reviews_create') {

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonResponse(['error' => 'Метод должен быть POST'], 405);
    }

    $full_name = trim($_POST['full_name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $text = trim($_POST['text'] ?? '');
    $categories = $_POST['categories'] ?? [];

    if (!$full_name || !$email || !$text) {
        jsonResponse(['error' => 'Все поля обязательны'], 400);
    }

    if (!is_array($categories) || empty($categories)) {
        jsonResponse(['error' => 'Выберите хотя бы одну категорию'], 400);
    }

    $uploadedFiles = [];
    if (!empty($_FILES['files'])) {
        foreach ($_FILES['files']['tmp_name'] as $key => $tmpName) {
            $name = $_FILES['files']['name'][$key];
            $size = $_FILES['files']['size'][$key];
            $type = $_FILES['files']['type'][$key];
            $error = $_FILES['files']['error'][$key];

            if ($error === UPLOAD_ERR_OK) {
                if ($size > MAX_FILE_SIZE) {
                    jsonResponse(['error' => "Файл $name слишком большой"], 400);
                }

                if (!in_array($type, ['image/jpeg','image/png','image/gif'])) {
                    jsonResponse(['error' => "Файл $name должен быть изображением"], 400);
                }

                $ext = pathinfo($name, PATHINFO_EXTENSION);
                $newName = uniqid('img_', true) . '.' . $ext;
                $dest = UPLOAD_DIR . $newName;

                if (!move_uploaded_file($tmpName, $dest)) {
                    jsonResponse(['error' => "Ошибка загрузки файла $name"], 500);
                }

                $uploadedFiles[] = 'uploads/' . $newName;
            }
        }
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("INSERT INTO reviews (full_name, email, text, files, status) 
                               VALUES (:full_name, :email, :text, :files, 'pending')");
        $stmt->execute([
            'full_name' => $full_name,
            'email' => $email,
            'text' => $text,
            'files' => $uploadedFiles ? json_encode($uploadedFiles, JSON_UNESCAPED_UNICODE) : null,
        ]);

        $reviewId = $pdo->lastInsertId();

        $stmtCat = $pdo->prepare("INSERT INTO review_category (review_id, category_id) VALUES (:r, :c)");

        foreach ($categories as $catId) {
            $stmtCat->execute(['r' => $reviewId, 'c' => $catId]);
        }

        $pdo->commit();
        jsonResponse(['message' => 'Отзыв успешно добавлен', 'id' => $reviewId]);
    } catch (Exception $e) {
        $pdo->rollBack();
        jsonResponse(['error' => 'Ошибка при сохранении отзыва', 'details' => $e->getMessage()], 500);
    }
}

if ($action === 'categories_list') {
    $stmt = $pdo->query("SELECT * FROM categories ORDER BY name");
    jsonResponse(['categories' => $stmt->fetchAll()]);
}

jsonResponse(['error' => 'Неизвестное действие'], 400);
