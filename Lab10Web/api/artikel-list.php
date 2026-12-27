<?php
/**
 * Praktikum 13 - daftar artikel dengan pencarian dan pagination (JSON).
 * GET ?q=kata&page=1&per_page=10&sort=terbaru|terlama
 */
require_once __DIR__ . '/../class/Database.php';
require_once __DIR__ . '/../class/Auth.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function listResponse($status, array $payload)
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    header('Allow: GET');
    listResponse(405, ['success' => false, 'message' => 'Method tidak diizinkan.']);
}

session_set_cookie_params([
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Lax',
    'path' => '/',
]);
session_start();
$loggedIn = Auth::check();
session_write_close(); // hanya membaca session, jangan mengunci request lain

if (!$loggedIn) {
    listResponse(401, ['success' => false, 'message' => 'Silakan login terlebih dahulu.']);
}

// ---------- validasi parameter di sisi server ----------
$q = $_GET['q'] ?? '';
$q = is_string($q) ? trim($q) : '';
if (mb_strlen($q) > 100) {
    listResponse(400, ['success' => false, 'message' => 'Kata kunci maksimal 100 karakter.']);
}

$page = filter_input(INPUT_GET, 'page', FILTER_VALIDATE_INT);
$page = ($page && $page > 0) ? $page : 1;

$perPage = filter_input(INPUT_GET, 'per_page', FILTER_VALIDATE_INT);
$perPage = in_array($perPage, [5, 10, 20], true) ? $perPage : 10;

$sort = (($_GET['sort'] ?? '') === 'terlama') ? 'terlama' : 'terbaru';

try {
    $db = new Database();
    $total = $db->countArtikel($q);
    $totalPages = (int) ceil($total / $perPage);
    // Halaman di luar rentang diarahkan ke halaman terakhir yang tersedia.
    $page = min($page, max(1, $totalPages));
    $items = $db->searchArtikel($q, $perPage, ($page - 1) * $perPage, $sort);

    listResponse(200, [
        'success' => true,
        'data' => $items,
        'pagination' => [
            'current_page' => $page,
            'per_page' => $perPage,
            'total' => $total,
            'total_pages' => $totalPages,
        ],
    ]);
} catch (Throwable $e) {
    error_log('[API artikel-list] ' . $e->getMessage());
    listResponse(500, ['success' => false, 'message' => 'Terjadi kesalahan saat mengambil data.']);
}
