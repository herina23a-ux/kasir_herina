<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Ambil semua pelanggan
        try {
            $stmt = $pdo->query("SELECT * FROM pelanggan");
            $customers = $stmt->fetchAll();
            sendResponse(true, $customers, 'Data pelanggan berhasil diambil');
        } catch (PDOException $e) {
            sendResponse(false, null, 'Gagal mengambil data pelanggan: ' . $e->getMessage());
        }
        break;
        
    case 'POST':
        // Tambah pelanggan baru
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['NamaPelanggan']) || empty($input['NamaPelanggan'])) {
            sendResponse(false, null, 'Nama pelanggan harus diisi');
        }
        
        try {
            $stmt = $pdo->prepare("INSERT INTO pelanggan (NamaPelanggan, Alamat, NomorTelepon) VALUES (?, ?, ?)");
            $stmt->execute([
                $input['NamaPelanggan'],
                $input['Alamat'] ?? '',
                $input['NomorTelepon'] ?? ''
            ]);
            
            sendResponse(true, ['PelangganID' => $pdo->lastInsertId()], 'Pelanggan berhasil ditambahkan');
        } catch (PDOException $e) {
            sendResponse(false, null, 'Gagal menambahkan pelanggan: ' . $e->getMessage());
        }
        break;
        
    default:
        sendResponse(false, null, 'Method tidak didukung');
}
?>