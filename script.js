// Konfigurasi API
const API_BASE = 'backend/';

// State aplikasi
let state = {
    products: [],
    customers: [],
    cart: [],
    currentCustomer: null,
    discount: 0
};

// Utility: debounce to limit frequent calls (e.g., search)
function debounce(fn, wait = 200) {
    let t;
    return function(...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
    };
}

// Inisialisasi aplikasi
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    updateDateTime();
    setInterval(updateDateTime, 1000);
});

// Fungsi inisialisasi
function initializeApp() {
    loadProducts();
    loadCustomers();
    updateCartDisplay();
}

// Setup event listeners
function setupEventListeners() {
    // Pencarian produk (debounced)
    const searchInput = document.getElementById('search-product');
    searchInput.addEventListener('input', debounce(filterProducts, 250));
    
    // Filter kategori
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filterProducts();
        });
    });
    
    // Transaksi baru
    document.getElementById('new-transaction').addEventListener('click', newTransaction);
    
    // Simpan transaksi
    document.getElementById('save-transaction').addEventListener('click', saveTransaction);
    
    // Tambah pelanggan
    document.getElementById('add-customer').addEventListener('click', showCustomerModal);
    
    // Pilih pelanggan
    document.getElementById('customer-select').addEventListener('change', function() {
        state.currentCustomer = this.value ? parseInt(this.value) : null;
    });
    
    // Diskon
    document.getElementById('discount').addEventListener('input', function() {
        state.discount = parseInt(this.value) || 0;
        updateTransactionSummary();
    });
    
    // Proses pembayaran
    document.getElementById('process-payment').addEventListener('click', processPayment);
    
    // Modal pelanggan
    document.getElementById('customer-form').addEventListener('submit', saveCustomer);
    document.getElementById('cancel-customer').addEventListener('click', hideCustomerModal);
    document.querySelector('#customer-modal .close').addEventListener('click', hideCustomerModal);
    
    // Modal struk
    document.querySelector('#receipt-modal .close').addEventListener('click', hideReceiptModal);
    document.getElementById('close-receipt').addEventListener('click', hideReceiptModal);
    document.getElementById('print-receipt').addEventListener('click', printReceipt);
    
    // Tutup modal saat klik di luar
    window.addEventListener('click', function(event) {
        const customerModal = document.getElementById('customer-modal');
        const receiptModal = document.getElementById('receipt-modal');
        
        if (event.target === customerModal) {
            hideCustomerModal();
        }
        if (event.target === receiptModal) {
            hideReceiptModal();
        }
    });
}

// Update tanggal dan waktu
function updateDateTime() {
    const now = new Date();
    document.getElementById('current-date').textContent = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    document.getElementById('current-time').textContent = now.toLocaleTimeString('id-ID');
}

// Load produk dari backend
async function loadProducts() {
    try {
        const response = await fetch(`${API_BASE}produk.php`);
        const data = await response.json();
        
        if (data.success) {
            state.products = data.data;
            renderProducts(state.products);
        } else {
            console.error('Gagal memuat produk:', data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        // Fallback data produk jika backend tidak tersedia
        state.products = [
            { ProdukID: 1, NamaProduk: "Nasi Goreng", Harga: 15000, Stok: 10, Kategori: "makanan" },
            { ProdukID: 2, NamaProduk: "Mie Goreng", Harga: 12000, Stok: 15, Kategori: "makanan" },
            { ProdukID: 3, NamaProduk: "Es Teh", Harga: 5000, Stok: 20, Kategori: "minuman" },
            { ProdukID: 4, NamaProduk: "Es Jeruk", Harga: 7000, Stok: 18, Kategori: "minuman" },
            { ProdukID: 5, NamaProduk: "Kerupuk", Harga: 3000, Stok: 25, Kategori: "makanan" }
        ];
        renderProducts(state.products);
    }
}

// Render daftar produk
function renderProducts(products) {
    const productList = document.getElementById('product-list');
    productList.innerHTML = '';
    
    if (products.length === 0) {
        productList.innerHTML = '<p class="no-products">Tidak ada produk ditemukan</p>';
        return;
    }
    
    products.forEach(product => {
        const productItem = document.createElement('div');
        productItem.className = 'product-item';
        productItem.setAttribute('data-id', product.ProdukID);
        productItem.setAttribute('data-category', product.Kategori || 'all');

        productItem.innerHTML = `
            <div class="product-thumb">${(product.Kategori || '').toUpperCase()}</div>
            <div class="product-info">
                <h4 title="${product.NamaProduk}">${product.NamaProduk}</h4>
                <div class="product-price">Rp ${formatNumber(product.Harga)}</div>
                <div class="product-stock">Stok: ${product.Stok}</div>
            </div>
        `;

        productItem.addEventListener('click', () => addToCart(product));
        productList.appendChild(productItem);
    });
}

// Filter produk berdasarkan pencarian dan kategori
function filterProducts() {
    const searchTerm = document.getElementById('search-product').value.toLowerCase();
    const activeCategory = document.querySelector('.category-btn.active').getAttribute('data-category');
    
    const filteredProducts = state.products.filter(product => {
        const matchesSearch = product.NamaProduk.toLowerCase().includes(searchTerm);
        const matchesCategory = activeCategory === 'all' || (product.Kategori || 'all') === activeCategory;
        
        return matchesSearch && matchesCategory;
    });
    
    renderProducts(filteredProducts);
}

// Load pelanggan dari backend
async function loadCustomers() {
    try {
        const response = await fetch(`${API_BASE}pelanggan.php`);
        const data = await response.json();
        
        if (data.success) {
            state.customers = data.data;
            renderCustomerSelect();
        } else {
            console.error('Gagal memuat pelanggan:', data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        // Fallback data pelanggan jika backend tidak tersedia
        state.customers = [
            { PelangganID: 1, NamaPelanggan: "Pelanggan Umum", Alamat: "", NomorTelepon: "" },
            { PelangganID: 2, NamaPelanggan: "Budi Santoso", Alamat: "Jl. Merdeka No. 123", NomorTelepon: "08123456789" },
            { PelangganID: 3, NamaPelanggan: "Siti Rahayu", Alamat: "Jl. Sudirman No. 45", NomorTelepon: "08765432109" }
        ];
        renderCustomerSelect();
    }
}

// Render dropdown pelanggan
function renderCustomerSelect() {
    const customerSelect = document.getElementById('customer-select');
    customerSelect.innerHTML = '<option value="">Pilih Pelanggan</option>';
    
    state.customers.forEach(customer => {
        const option = document.createElement('option');
        option.value = customer.PelangganID;
        option.textContent = customer.NamaPelanggan;
        customerSelect.appendChild(option);
    });
}

// Tambah produk ke keranjang
function addToCart(product) {
    // Cek apakah produk sudah ada di keranjang
    const existingItem = state.cart.find(item => item.ProdukID === product.ProdukID);
    
    if (existingItem) {
        // Jika sudah ada, tambah jumlah
        if (existingItem.JumlahProduk < product.Stok) {
            existingItem.JumlahProduk++;
            existingItem.Subtotal = existingItem.JumlahProduk * product.Harga;
        } else {
            alert(`Stok ${product.NamaProduk} tidak mencukupi!`);
            return;
        }
    } else {
        // Jika belum ada, tambah item baru
        if (product.Stok > 0) {
            state.cart.push({
                DetailID: Date.now(), // ID sementara
                ProdukID: product.ProdukID,
                NamaProduk: product.NamaProduk,
                Harga: product.Harga,
                JumlahProduk: 1,
                Subtotal: product.Harga
            });
        } else {
            alert(`Stok ${product.NamaProduk} habis!`);
            return;
        }
    }
    
    updateCartDisplay();
    updateTransactionSummary();

    // Small visual feedback on the product card
    try {
        const productEl = document.querySelector(`.product-item[data-id="${product.ProdukID}"]`);
        if (productEl) {
            productEl.classList.add('added');
            setTimeout(() => productEl.classList.remove('added'), 700);
        }

        // Brief pulse on cart area to indicate change
        const cartArea = document.querySelector('.cart-container');
        if (cartArea && cartArea.animate) {
            cartArea.animate([
                { boxShadow: '0 0 0 rgba(0,0,0,0)' },
                { boxShadow: '0 14px 30px rgba(16,24,40,0.06)' },
                { boxShadow: '0 0 0 rgba(0,0,0,0)' }
            ], { duration: 420, easing: 'ease-out' });
        }
    } catch (e) { /* fail gracefully */ }
}

// Update tampilan keranjang
function updateCartDisplay() {
    const cartItems = document.getElementById('cart-items');
    const cartEmpty = document.getElementById('cart-empty');
    
    if (state.cart.length === 0) {
        cartItems.innerHTML = '';
        cartEmpty.classList.add('show');
        return;
    }
    
    cartEmpty.classList.remove('show');
    cartItems.innerHTML = '';
    
    state.cart.forEach(item => {
        const row = document.createElement('tr');
        row.className = 'cart-item';
        row.setAttribute('data-id', item.DetailID);
        
        row.innerHTML = `
            <td>${item.NamaProduk}</td>
            <td>Rp ${formatNumber(item.Harga)}</td>
            <td>
                <div class="cart-item-quantity">
                    <button class="quantity-btn decrease">-</button>
                    <input type="number" class="quantity-input" value="${item.JumlahProduk}" min="1">
                    <button class="quantity-btn increase">+</button>
                </div>
            </td>
            <td>Rp ${formatNumber(item.Subtotal)}</td>
            <td>
                <button class="remove-item">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        // Event listeners untuk kuantitas
        const decreaseBtn = row.querySelector('.decrease');
        const increaseBtn = row.querySelector('.increase');
        const quantityInput = row.querySelector('.quantity-input');
        const removeBtn = row.querySelector('.remove-item');
        
        decreaseBtn.addEventListener('click', () => updateQuantity(item.DetailID, -1));
        increaseBtn.addEventListener('click', () => updateQuantity(item.DetailID, 1));
        quantityInput.addEventListener('change', (e) => setQuantity(item.DetailID, parseInt(e.target.value)));
        removeBtn.addEventListener('click', () => removeFromCart(item.DetailID));
        
        cartItems.appendChild(row);
    });
}

// Update kuantitas item
function updateQuantity(itemId, change) {
    const item = state.cart.find(item => item.DetailID === itemId);
    if (!item) return;
    
    const product = state.products.find(p => p.ProdukID === item.ProdukID);
    if (!product) return;
    
    const newQuantity = item.JumlahProduk + change;
    
    if (newQuantity < 1) {
        removeFromCart(itemId);
        return;
    }
    
    if (newQuantity > product.Stok) {
        alert(`Stok ${product.NamaProduk} tidak mencukupi!`);
        return;
    }
    
    item.JumlahProduk = newQuantity;
    item.Subtotal = newQuantity * item.Harga;
    
    updateCartDisplay();
    updateTransactionSummary();
}

// Set kuantitas item
function setQuantity(itemId, quantity) {
    if (quantity < 1) {
        removeFromCart(itemId);
        return;
    }
    
    const item = state.cart.find(item => item.DetailID === itemId);
    if (!item) return;
    
    const product = state.products.find(p => p.ProdukID === item.ProdukID);
    if (!product) return;
    
    if (quantity > product.Stok) {
        alert(`Stok ${product.NamaProduk} tidak mencukupi!`);
        quantity = product.Stok;
    }
    
    item.JumlahProduk = quantity;
    item.Subtotal = quantity * item.Harga;
    
    updateCartDisplay();
    updateTransactionSummary();
}

// Hapus item dari keranjang
function removeFromCart(itemId) {
    state.cart = state.cart.filter(item => item.DetailID !== itemId);
    updateCartDisplay();
    updateTransactionSummary();
}

// Update ringkasan transaksi
function updateTransactionSummary() {
    const totalItems = state.cart.reduce((sum, item) => sum + item.JumlahProduk, 0);
    const totalPrice = state.cart.reduce((sum, item) => sum + item.Subtotal, 0);
    const discountAmount = totalPrice * (state.discount / 100);
    const totalPayment = totalPrice - discountAmount;
    
    document.getElementById('total-items').textContent = totalItems;
    document.getElementById('total-price').textContent = `Rp ${formatNumber(totalPrice)}`;
    document.getElementById('total-payment').textContent = `Rp ${formatNumber(totalPayment)}`;
    
    // Update kembalian jika sudah ada input pembayaran
    const paymentAmount = parseFloat(document.getElementById('payment-amount').value) || 0;
    if (paymentAmount > 0) {
        const change = paymentAmount - totalPayment;
        document.getElementById('change').textContent = `Rp ${formatNumber(change)}`;
        document.getElementById('change-amount').classList.toggle('show', change >= 0);
    }
}

// Transaksi baru
function newTransaction() {
    if (state.cart.length > 0 && !confirm('Transaksi saat ini akan dibatalkan. Lanjutkan?')) {
        return;
    }
    
    state.cart = [];
    state.currentCustomer = null;
    state.discount = 0;
    
    document.getElementById('customer-select').value = '';
    document.getElementById('discount').value = '0';
    document.getElementById('payment-amount').value = '';
    
    updateCartDisplay();
    updateTransactionSummary();
    document.getElementById('change-amount').classList.remove('show');
}

// Simpan transaksi ke backend
async function saveTransaction() {
    if (state.cart.length === 0) {
        alert('Keranjang belanja kosong!');
        return;
    }
    
    const totalHarga = state.cart.reduce((sum, item) => sum + item.Subtotal, 0);
    const discountAmount = totalHarga * (state.discount / 100);
    const totalBayar = totalHarga - discountAmount;
    
    const transaksiData = {
        TanggalPenjualan: new Date().toISOString().split('T')[0],
        TotalHarga: totalBayar,
        PelangganID: state.currentCustomer || 1, // Default ke pelanggan umum
        DetailPenjualan: state.cart.map(item => ({
            ProdukID: item.ProdukID,
            JumlahProduk: item.JumlahProduk,
            Subtotal: item.Subtotal
        }))
    };
    
    try {
        const response = await fetch(`${API_BASE}penjualan.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(transaksiData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Transaksi berhasil disimpan!');
            newTransaction();
            
            // Refresh stok produk
            loadProducts();
        } else {
            alert('Gagal menyimpan transaksi: ' + result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        // Simulasi sukses jika backend tidak tersedia
        alert('Transaksi berhasil disimpan! (Demo)');
        newTransaction();
    }
}

// Proses pembayaran
function processPayment() {
    if (state.cart.length === 0) {
        alert('Keranjang belanja kosong!');
        return;
    }
    
    const paymentAmount = parseFloat(document.getElementById('payment-amount').value);
    const totalPayment = parseFloat(
        document.getElementById('total-payment').textContent.replace('Rp ', '').replace(/\./g, '')
    );
    
    if (!paymentAmount || paymentAmount <= 0) {
        alert('Masukkan jumlah pembayaran!');
        return;
    }
    
    if (paymentAmount < totalPayment) {
        alert('Jumlah pembayaran kurang!');
        return;
    }
    
    const change = paymentAmount - totalPayment;
    document.getElementById('change').textContent = `Rp ${formatNumber(change)}`;
    document.getElementById('change-amount').classList.add('show');
    
    // Tampilkan struk
    showReceipt(paymentAmount, change);
}

// Tampilkan modal pelanggan
function showCustomerModal() {
    document.getElementById('customer-modal').classList.add('show');
    document.getElementById('customer-name').focus();
}

// Sembunyikan modal pelanggan
function hideCustomerModal() {
    document.getElementById('customer-modal').classList.remove('show');
    document.getElementById('customer-form').reset();
}

// Simpan pelanggan baru
async function saveCustomer(e) {
    e.preventDefault();
    
    const nama = document.getElementById('customer-name').value;
    const alamat = document.getElementById('customer-address').value;
    const telepon = document.getElementById('customer-phone').value;
    
    if (!nama) {
        alert('Nama pelanggan harus diisi!');
        return;
    }
    
    const customerData = {
        NamaPelanggan: nama,
        Alamat: alamat,
        NomorTelepon: telepon
    };
    
    try {
        const response = await fetch(`${API_BASE}pelanggan.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(customerData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Pelanggan berhasil ditambahkan!');
            hideCustomerModal();
            loadCustomers();
        } else {
            alert('Gagal menambahkan pelanggan: ' + result.message);
        }
    } catch (error) {
        console.error('Error:', error);
        // Simulasi sukses jika backend tidak tersedia
        alert('Pelanggan berhasil ditambahkan! (Demo)');
        hideCustomerModal();
        
        // Tambahkan ke state lokal
        const newCustomer = {
            PelangganID: state.customers.length + 1,
            ...customerData
        };
        state.customers.push(newCustomer);
        renderCustomerSelect();
    }
}

// Tampilkan struk
function showReceipt(paymentAmount, change) {
    const receiptContent = document.getElementById('receipt-content');
    const totalPayment = parseFloat(
        document.getElementById('total-payment').textContent.replace('Rp ', '').replace(/\./g, '')
    );
    
    let receiptHTML = `
        <div class="receipt-header">
            <h3>POS UMKM</h3>
            <p>Jl. Contoh No. 123</p>
            <p>Telp: (021) 1234567</p>
            <p>${new Date().toLocaleString('id-ID')}</p>
        </div>
        <div class="receipt-items">
    `;
    
    state.cart.forEach(item => {
        receiptHTML += `
            <div class="receipt-item">
                <div>${item.NamaProduk} x${item.JumlahProduk}</div>
                <div>Rp ${formatNumber(item.Subtotal)}</div>
            </div>
        `;
    });
    
    receiptHTML += `
        </div>
        <div class="receipt-totals">
            <div class="receipt-total">
                <span>Total:</span>
                <span>Rp ${formatNumber(totalPayment + (totalPayment * state.discount / 100))}</span>
            </div>
    `;
    
    if (state.discount > 0) {
        receiptHTML += `
            <div class="receipt-total">
                <span>Diskon ${state.discount}%:</span>
                <span>- Rp ${formatNumber(totalPayment * state.discount / 100)}</span>
            </div>
        `;
    }
    
    receiptHTML += `
            <div class="receipt-total">
                <span>Total Bayar:</span>
                <span>Rp ${formatNumber(totalPayment)}</span>
            </div>
            <div class="receipt-total">
                <span>Tunai:</span>
                <span>Rp ${formatNumber(paymentAmount)}</span>
            </div>
            <div class="receipt-total">
                <span>Kembali:</span>
                <span>Rp ${formatNumber(change)}</span>
            </div>
        </div>
        <div class="receipt-footer">
            <p>Terima kasih atas kunjungan Anda!</p>
        </div>
    `;
    
    receiptContent.innerHTML = receiptHTML;
    document.getElementById('receipt-modal').classList.add('show');
}

// Sembunyikan modal struk
function hideReceiptModal() {
    document.getElementById('receipt-modal').classList.remove('show');
}

// Cetak struk
function printReceipt() {
    const receiptContent = document.getElementById('receipt-content').innerHTML;
    const printWindow = window.open('', '_blank');
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Struk Pembayaran</title>
            <style>
                body { 
                    font-family: 'Courier New', monospace; 
                    font-size: 12px; 
                    margin: 0; 
                    padding: 10px;
                    width: 80mm;
                }
                .receipt-header { text-align: center; margin-bottom: 10px; }
                .receipt-header h3 { margin: 0; font-size: 14px; }
                .receipt-item { display: flex; justify-content: space-between; margin-bottom: 3px; }
                .receipt-totals { border-top: 1px dashed #000; padding-top: 5px; margin-top: 5px; }
                .receipt-total { display: flex; justify-content: space-between; margin-bottom: 3px; }
                .receipt-footer { text-align: center; margin-top: 10px; font-style: italic; }
                @media print { 
                    body { margin: 0; padding: 0; } 
                }
            </style>
        </head>
        <body>
            ${receiptContent}
        </body>
        </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
}

// Format angka ke format Rupiah
function formatNumber(number) {
    return new Intl.NumberFormat('id-ID').format(number);
}