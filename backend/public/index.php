<?php
// REST API router. Run via start.ps1 (php built-in server).
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (PHP_SAPI === 'cli-server' && str_starts_with($path, '/uploads/') && is_file(__DIR__ . $path)) return false;

// ---- env ----
$env = [];
foreach (@file(__DIR__ . '/../.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $l) {
    if ($l[0] === '#' || !str_contains($l, '=')) continue;
    [$k, $v] = explode('=', $l, 2);
    $env[trim($k)] = trim($v);
}

// ---- CORS + helpers ----
header('Access-Control-Allow-Origin: ' . ($env['CORS_ORIGIN'] ?? '*'));
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function respond($data, int $code = 200): never { http_response_code($code); echo json_encode($data); exit; }

function db(array $env): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $opts = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC];
    if (($env['DB_SSL'] ?? '') === 'true') {
        $opts[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = false;
        if (!empty($env['DB_SSL_CA'])) $opts[PDO::MYSQL_ATTR_SSL_CA] = $env['DB_SSL_CA'];
        else $opts[PDO::MYSQL_ATTR_SSL_CIPHER] = 'DEFAULT'; // forces TLS without a CA file
    }
    $dsn = "mysql:host={$env['DB_HOST']};port={$env['DB_PORT']};dbname={$env['DB_NAME']};charset=utf8mb4";
    $pdo = new PDO($dsn, $env['DB_USER'], $env['DB_PASSWORD'], $opts);
    $pdo->exec(file_get_contents(__DIR__ . '/../schema.sql')); // auto-create table
    return $pdo;
}

function present(array $p, array $env): array {
    $p['image_url'] = rtrim($env['UPLOAD_BASE_URL'] ?? '', '/') . '/' . $p['image'];
    return $p;
}

const MIMES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];

function validate(array $in, bool $imageRequired): array {
    $e = [];
    $title = trim($in['title'] ?? '');
    $desc = trim($in['description'] ?? '');
    $date = trim($in['publish_date'] ?? '');
    if (mb_strlen($title) < 3 || mb_strlen($title) > 150) $e['title'] = 'Title must be 3-150 characters.';
    if (mb_strlen($desc) < 10) $e['description'] = 'Description must be at least 10 characters.';
    $d = DateTime::createFromFormat('Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) $e['publish_date'] = 'Valid publish date required.';
    $f = $_FILES['image'] ?? null;
    $hasFile = $f && $f['error'] !== UPLOAD_ERR_NO_FILE;
    if ($hasFile) {
        if ($f['error'] !== UPLOAD_ERR_OK) $e['image'] = 'Image upload failed.';
        elseif ($f['size'] > 2 * 1024 * 1024) $e['image'] = 'Image must be 2MB or smaller.';
        elseif (!isset(MIMES[(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name'])])) $e['image'] = 'Only JPG, PNG, WEBP or GIF images are allowed.';
    } elseif ($imageRequired) $e['image'] = 'Image is required.';
    return [$e, ['title' => $title, 'desc' => $desc, 'date' => $date, 'hasFile' => $hasFile]];
}

function saveImage(): string {
    $ext = MIMES[(new finfo(FILEINFO_MIME_TYPE))->file($_FILES['image']['tmp_name'])];
    $name = bin2hex(random_bytes(12)) . '.' . $ext;
    $dir = __DIR__ . '/uploads';
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    if (!@move_uploaded_file($_FILES['image']['tmp_name'], "$dir/$name")) throw new RuntimeException('Could not save image');
    return $name;
}

function deleteImage(string $name): void {
    $f = __DIR__ . '/uploads/' . basename($name);
    if (is_file($f)) unlink($f);
}

// ---- routes ----
try {
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method === 'POST' && ($_POST['_method'] ?? '') === 'PUT') $method = 'PUT'; // multipart update
    if (!preg_match('#^/api/posts(?:/(\d+))?/?$#', $path, $m)) respond(['error' => 'Not found'], 404);
    $id = isset($m[1]) ? (int)$m[1] : null;
    $pdo = db($env);

    if ($method === 'GET' && !$id) {
        $rows = $pdo->query('SELECT * FROM posts ORDER BY publish_date DESC, id DESC')->fetchAll();
        respond(array_map(fn($r) => present($r, $env), $rows));
    }
    if ($method === 'GET') {
        $s = $pdo->prepare('SELECT * FROM posts WHERE id = ?'); $s->execute([$id]);
        $row = $s->fetch() ?: respond(['error' => 'Post not found'], 404);
        respond(present($row, $env));
    }
    if ($method === 'POST' && !$id) {
        [$e, $v] = validate($_POST, true);
        if ($e) respond(['errors' => $e], 422);
        $img = saveImage();
        $pdo->prepare('INSERT INTO posts (title, description, image, publish_date) VALUES (?,?,?,?)')
            ->execute([$v['title'], $v['desc'], $img, $v['date']]);
        $s = $pdo->prepare('SELECT * FROM posts WHERE id = ?'); $s->execute([$pdo->lastInsertId()]);
        respond(present($s->fetch(), $env), 201);
    }
    if ($method === 'PUT' && $id) {
        $s = $pdo->prepare('SELECT * FROM posts WHERE id = ?'); $s->execute([$id]);
        $old = $s->fetch() ?: respond(['error' => 'Post not found'], 404);
        [$e, $v] = validate($_POST, false);
        if ($e) respond(['errors' => $e], 422);
        $img = $old['image'];
        if ($v['hasFile']) { $img = saveImage(); deleteImage($old['image']); }
        $pdo->prepare('UPDATE posts SET title=?, description=?, image=?, publish_date=? WHERE id=?')
            ->execute([$v['title'], $v['desc'], $img, $v['date'], $id]);
        $s->execute([$id]);
        respond(present($s->fetch(), $env));
    }
    if ($method === 'DELETE' && $id) {
        $s = $pdo->prepare('SELECT image FROM posts WHERE id = ?'); $s->execute([$id]);
        $old = $s->fetch() ?: respond(['error' => 'Post not found'], 404);
        $pdo->prepare('DELETE FROM posts WHERE id = ?')->execute([$id]);
        deleteImage($old['image']);
        respond(['message' => 'Deleted']);
    }
    respond(['error' => 'Method not allowed'], 405);
} catch (Throwable $ex) {
    respond(['error' => 'Server error: ' . $ex->getMessage()], 500);
}
