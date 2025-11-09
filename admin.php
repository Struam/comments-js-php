<?php

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/config.php';

define('UPLOAD_DIR', __DIR__ . '/uploads/');

if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);

define('MAX_FILE_SIZE', 5 * 1024 * 1024);

$allowedMime = ['image/jpeg', 'image/png', 'image/gif'];

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

function jsonResponse($data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function getJsonInput(): array
{
    $input = file_get_contents('php://input');
    return $input ? json_decode($input, true) : [];
}

$action = $_GET['action'] ?? null;
if (!$action) jsonResponse(['error' => 'Не указано действие'], 400);

if (str_starts_with($action, 'categories')) {
    switch ($action) {
        case 'categories_list':
            $stmt = $pdo->query("SELECT * FROM categories ORDER BY name");
            jsonResponse(['categories' => $stmt->fetchAll()]);
            break;

        case 'categories_create':
            $data = getJsonInput();
            if (empty($data['name'])) jsonResponse(['error' => 'Не указано наименование категории'], 400);
            $stmt = $pdo->prepare("INSERT INTO categories (name) VALUES (:name)");
            $stmt->execute(['name' => trim($data['name'])]);
            jsonResponse(['message' => 'Категория добавлена', 'id' => $pdo->lastInsertId()]);
            break;

        case 'categories_update':
            $data = getJsonInput();
            if (empty($data['id']) || empty($data['name'])) jsonResponse(['error' => 'Ошибка ввода'], 400);
            $stmt = $pdo->prepare("UPDATE categories SET name = :name WHERE id = :id");
            $stmt->execute(['id' => $data['id'], 'name' => trim($data['name'])]);
            jsonResponse(['message' => 'Категория обновлена']);
            break;

        case 'categories_delete':
            $data = getJsonInput();
            if (empty($data['id'])) jsonResponse(['error' => 'Не указан ID категории'], 400);
            $stmt = $pdo->prepare("DELETE FROM categories WHERE id = :id");
            $stmt->execute(['id' => $data['id']]);
            jsonResponse(['message' => 'Категория удалена']);
            break;
    }
}

if (str_starts_with($action, 'reviews')) {
    switch ($action) {
        case 'reviews_list':
            $sql = "SELECT r.*, 
                        GROUP_CONCAT(c.name SEPARATOR ', ') AS categories
                    FROM reviews r
                    LEFT JOIN review_category rc ON r.id = rc.review_id
                    LEFT JOIN categories c ON rc.category_id = c.id
                    GROUP BY r.id
                    ORDER BY r.created_at DESC";
            $stmt = $pdo->query($sql);
            jsonResponse(['reviews' => $stmt->fetchAll()]);
            break;

        case 'reviews_update':
            $data = getJsonInput();
            if (empty($data['id'])) jsonResponse(['error' => 'Не указан ID отзыва'], 400);

            if (empty($data['full_name']) || empty($data['email']) || empty($data['text'])) {
                jsonResponse(['error' => 'Все поля обязательны'], 400);
            }

            if (!is_array($data['categories']) || empty($data['categories'])) {
                jsonResponse(['error' => 'Выберите хотя бы одну категорию'], 400);
            }

            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare("UPDATE reviews 
                    SET full_name = :full_name, email = :email, text = :text, files = :files, status = :status 
                    WHERE id = :id");
                $stmt->execute([
                    'id' => $data['id'],
                    'full_name' => $data['full_name'],
                    'email' => $data['email'],
                    'text' => $data['text'],
                    'files' => isset($data['files']) ? json_encode($data['files'], JSON_UNESCAPED_UNICODE) : null,
                    'status' => $data['status'] ?? 'pending',
                ]);

                $pdo->prepare("DELETE FROM review_category WHERE review_id = ?")->execute([$data['id']]);
                if (!empty($data['categories'])) {
                    $catStmt = $pdo->prepare("INSERT INTO review_category (review_id, category_id) VALUES (:r, :c)");
                    foreach ($data['categories'] as $catId) {
                        $catStmt->execute(['r' => $data['id'], 'c' => $catId]);
                    }
                }

                $pdo->commit();
                jsonResponse(['message' => 'Отзыв обновлен']);
            } catch (Exception $e) {
                $pdo->rollBack();
                jsonResponse(['error' => 'Ошибка обновления отзыва', 'details' => $e->getMessage()], 500);
            }
            break;

        case 'reviews_delete':
            $data = getJsonInput();
            if (empty($data['id'])) jsonResponse(['error' => 'Не указан ID отзыва'], 400);
            $stmt = $pdo->prepare("DELETE FROM reviews WHERE id = :id");
            $stmt->execute(['id' => $data['id']]);
            jsonResponse(['message' => 'Отзыв удален']);
            break;

        case 'reviews_status':
            $data = getJsonInput();
            if (empty($data['id']) || empty($data['status'])) jsonResponse(['error' => 'Invalid input'], 400);
            $stmt = $pdo->prepare("UPDATE reviews SET status = :status WHERE id = :id");
            $stmt->execute(['id' => $data['id'], 'status' => $data['status']]);
            jsonResponse(['message' => 'Статус обновлен']);
            break;
    }
}

if ($action === 'upload_file') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonResponse(['error' => 'Метод должен быть POST'], 405);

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

    jsonResponse(['files'=>$uploadedFiles]);
}

jsonResponse(['error' => 'Неизвестное действие'], 400);
