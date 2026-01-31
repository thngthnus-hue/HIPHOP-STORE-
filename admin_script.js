// 1. CHECK AUTH
if (localStorage.getItem('isAdmin') !== 'true') {
    alert('⛔ กรุณาเข้าสู่ระบบ Admin ก่อน');
    window.location.href = 'admin_login.html';
}

function adminLogout() {
    localStorage.removeItem('isAdmin');
    window.location.href = 'index.html';
}

// 2. DATA LOADING (AUTO SYNC)
const defaults = (typeof DEFAULT_PRODUCTS !== 'undefined' ? DEFAULT_PRODUCTS : []);
let storedProducts = JSON.parse(localStorage.getItem('products'));

// ⚠️ เช็คและอัปเดตข้อมูลอัตโนมัติถ้าของเก่าน้อยกว่าของใหม่
if (!storedProducts || storedProducts.length < defaults.length) {
    storedProducts = defaults;
    localStorage.setItem('products', JSON.stringify(storedProducts));
}

let products = storedProducts;
let orders = JSON.parse(localStorage.getItem('shopOrders')) || JSON.parse(localStorage.getItem('orders')) || [];

function init() {
    renderStats();
    renderProductTable();
    renderOrderTable();
}

// 3. TAB SYSTEM
function showTab(tabName) {
    // Hide all
    document.querySelectorAll('.section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.menu-btn').forEach(el => el.classList.remove('active'));
    
    // Show target
    document.getElementById(`tab-${tabName}`).classList.add('active');
    
    // Highlight Menu
    const titles = { dashboard: 'แดชบอร์ดร้านค้า', products: 'จัดการสินค้า', orders: 'รายการคำสั่งซื้อ' };
    document.getElementById('page-title').innerText = titles[tabName];
    
    // Find button to highlight
    const btns = document.querySelectorAll('.menu-btn');
    if(tabName === 'dashboard') btns[0].classList.add('active');
    if(tabName === 'products') btns[1].classList.add('active');
    if(tabName === 'orders') btns[2].classList.add('active');
}

// 4. DASHBOARD STATS
function renderStats() {
    document.getElementById('total-products').innerText = products.length;
    document.getElementById('total-orders').innerText = orders.length;
    
    const revenue = orders.reduce((sum, order) => sum + (order.status !== 'cancelled' ? order.total : 0), 0);
    document.getElementById('total-sales').innerText = '฿' + revenue.toLocaleString();

    // Render Recent Orders in Dashboard
    const tbody = document.getElementById('dashboard-orders');
    tbody.innerHTML = '';
    orders.slice().reverse().slice(0, 5).forEach(order => {
        const badgeClass = order.status === 'completed' ? 'badge-success' : 'badge-pending';
        tbody.innerHTML += `
            <tr>
                <td>${order.id}</td>
                <td>${order.customer}</td>
                <td>฿${order.total.toLocaleString()}</td>
                <td><span class="badge ${badgeClass}">${order.status}</span></td>
            </tr>
        `;
    });

    // --- CHART.JS SETUP ---
    // ตรวจสอบว่าหน้าเว็บมี canvas หรือไม่ (ป้องกัน error)
    const ctxElement = document.getElementById('salesChart');
    if (ctxElement) {
        const ctx = ctxElement.getContext('2d');
        const totalSales = revenue;
        const totalCost = totalSales * 0.7; // สมมติทุน 70%
        const totalProfit = totalSales - totalCost;

        if(window.myChart) window.myChart.destroy();

        window.myChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['ยอดขาย', 'ต้นทุน', 'กำไร'],
                datasets: [{
                    label: 'สรุปยอดเงิน (บาท)',
                    data: [totalSales, totalCost, totalProfit],
                    backgroundColor: [
                        'rgba(33, 150, 243, 0.5)',
                        'rgba(233, 30, 99, 0.5)',
                        'rgba(76, 175, 80, 0.5)'
                    ],
                    borderColor: [
                        'rgba(33, 150, 243, 1)',
                        'rgba(233, 30, 99, 1)',
                        'rgba(76, 175, 80, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, grid: { color: '#333' }, ticks: { color: '#aaa' } },
                    x: { grid: { display: false }, ticks: { color: '#fff' } }
                },
                plugins: {
                    legend: { display: false },
                    title: { display: true, text: 'ภาพรวมสถานะการเงิน', color: '#fff', font: { size: 16 } }
                }
            }
        });
        
        // Update Stats Text Cards
        document.getElementById('stat-sales').innerText = '฿' + totalSales.toLocaleString();
        document.getElementById('stat-cost').innerText = '฿' + totalCost.toLocaleString();
        document.getElementById('stat-profit').innerText = '฿' + totalProfit.toLocaleString();
    }
}

// 5. PRODUCT MANAGEMENT
function renderProductTable() {
    const tbody = document.getElementById('product-list');
    tbody.innerHTML = '';
    products.forEach((p, index) => {
        let img = p.image || "https://via.placeholder.com/50";
        tbody.innerHTML += `
            <tr>
                <td><img src="${img}" class="product-img-sm" onerror="this.src='https://via.placeholder.com/50'"></td>
                <td>${p.name}</td>
                <td><span class="badge badge-pending" style="color:#aaa; border:1px solid #333;">${p.category}</span></td>
                <td>฿${p.price.toLocaleString()}</td>
                <td>
                    <button class="btn-icon btn-edit" onclick="editProduct(${index})"><i class="fas fa-edit"></i></button>
                    <button class="btn-icon btn-del" onclick="deleteProduct(${index})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

function saveProduct() {
    const id = document.getElementById('p-id').value;
    const name = document.getElementById('p-name').value;
    const price = parseInt(document.getElementById('p-price').value);
    const cat = document.getElementById('p-cat').value;
    const img = document.getElementById('p-img').value;

    if(!name || !price) return alert('กรุณากรอกข้อมูลให้ครบ');

    if(id !== '') {
        // Edit
        products[id] = { ...products[id], name, price, category: cat, image: img };
    } else {
        // Add
        const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
        products.push({ id: newId, name, price, category: cat, image: img });
    }

    localStorage.setItem('products', JSON.stringify(products));
    resetForm();
    renderProductTable();
    renderStats(); // Update stats
    alert('✅ บันทึกสินค้าเรียบร้อย');
}

function editProduct(index) {
    const p = products[index];
    document.getElementById('p-id').value = index;
    document.getElementById('p-name').value = p.name;
    document.getElementById('p-price').value = p.price;
    document.getElementById('p-cat').value = p.category;
    document.getElementById('p-img').value = p.image;
}

function deleteProduct(index) {
    if(confirm('ยืนยันลบสินค้านี้?')) {
        products.splice(index, 1);
        localStorage.setItem('products', JSON.stringify(products));
        renderProductTable();
        renderStats();
    }
}

function resetForm() {
    document.getElementById('p-id').value = '';
    document.getElementById('p-name').value = '';
    document.getElementById('p-price').value = '';
    document.getElementById('p-img').value = '';
}

// 6. ORDER MANAGEMENT
function renderOrderTable() {
    const tbody = document.getElementById('order-list');
    tbody.innerHTML = '';
    orders.slice().reverse().forEach((order, index) => {
        // Calculate original index because we reversed
        const realIndex = orders.length - 1 - index;
        
        const itemsList = order.items.map(i => `${i.name} (x${i.qty})`).join('<br>');
        const badgeClass = order.status === 'completed' ? 'badge-success' : 'badge-pending';
        const actionBtn = order.status === 'pending' 
            ? `<button class="btn-icon btn-check" onclick="completeOrder(${realIndex})" title="ยืนยันจัดส่ง"><i class="fas fa-check-circle"></i></button>` 
            : '';

        tbody.innerHTML += `
            <tr>
                <td style="font-family:monospace;">${order.id}</td>
                <td>
                    ${order.customer}<br>
                    <span style="font-size:0.8rem; color:#888;">${order.phone}</span>
                </td>
                <td style="max-width: 150px; font-size:0.8rem;">${order.address}</td>
                <td style="font-size:0.8rem; color:#aaa;">${itemsList}</td>
                <td>${order.paymentMethod || '-'}</td>
                <td style="font-weight:bold; color:var(--primary);">฿${order.total.toLocaleString()}</td>
                <td><span class="badge ${badgeClass}">${order.status}</span></td>
                <td>
                    ${actionBtn}
                    <button class="btn-icon btn-del" onclick="deleteOrder(${realIndex})" title="ลบ"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

function completeOrder(index) {
    if(confirm('ยืนยันว่าจัดส่งสินค้าแล้ว?')) {
        orders[index].status = 'completed';
        saveOrders();
        renderOrderTable();
        renderStats();
    }
}

function deleteOrder(index) {
    if(confirm('ลบประวัติคำสั่งซื้อนี้?')) {
        orders.splice(index, 1);
        saveOrders();
        renderOrderTable();
        renderStats();
    }
}

function saveOrders() {
    localStorage.setItem('shopOrders', JSON.stringify(orders));
    // Save to legacy key too just in case
    localStorage.setItem('orders', JSON.stringify(orders));
}

// Start
init();