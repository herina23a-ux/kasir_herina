<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'POST':
        // Simpan transaksi penjualan
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['TotalHarga']) || !isset($input['DetailPenjualan']) || empty($input['DetailPenjualan'])) {
            sendResponse(false, null, 'Data transaksi tidak lengkap');
        }
        
        try {
            $pdo->beginTransaction();
            
            // Insert ke tabel penjualan
            $stmt = $pdo->prepare("INSERT INTO penjualan (TanggalPenjualan, TotalHarga, PelangganID) VALUES (?, ?, ?)");
            $stmt->execute([
                $input['TanggalPenjualan'],
                $input['TotalHarga'],
                $input['PelangganID'] ?? 1
            ]);
            
            $penjualanID = $pdo->lastInsertId();
            
            // Insert detail penjualan
            $stmt = $pdo->prepare("INSERT INTO detailpenjualan (PenjualanID, ProdukID, JumlahProduk, Subtotal) VALUES (?, ?, ?, ?)");
            
            foreach ($input['DetailPenjualan'] as $detail) {
                $stmt->execute([
                    $penjualanID,
                    $detail['ProdukID'],
                    $detail['JumlahProduk'],
                    $detail['Subtotal']
                ]);
                
                // Update stok produk
                $updateStmt = $pdo->prepare("UPDATE produk SET Stok = Stok - ? WHERE ProdukID = ?");
                $updateStmt->execute([$detail['JumlahProduk'], $detail['ProdukID']]);
            }
            
            $pdo->commit();
            sendResponse(true, ['PenjualanID' => $penjualanID], 'Transaksi berhasil disimpan');
        } catch (PDOException $e) {
            $pdo->rollBack();
            sendResponse(false, null, 'Gagal menyimpan transaksi: ' . $e->getMessage());
        }
        break;
        
    default:
        sendResponse(false, null, 'Method tidak didukung');
}
?>