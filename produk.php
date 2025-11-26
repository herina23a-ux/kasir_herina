<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Ambil semua produk
        try {
            $stmt = $pdo->query("SELECT * FROM produk");
            $products = $stmt->fetchAll();
            sendResponse(true, $products, 'Data produk berhasil diambil');
        } catch (PDOException $e) {
            sendResponse(false, null, 'Gagal mengambil data produk: ' . $e->getMessage());
        }
        break;
        
    default:
        sendResponse(false, null, 'Method tidak didukung');
}
?>