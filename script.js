/* ===== 1. โหลดข้อมูลสินค้า ===== */
const products = (typeof DEFAULT_PRODUCTS !== 'undefined' ? DEFAULT_PRODUCTS : []);
localStorage.setItem('products', JSON.stringify(products));

let cart = [];
let currentProduct = null;

/* ===== 2. ระบบ Navbar & User ===== */
const currentUser = localStorage.getItem('currentUser');
const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
const isAdmin = localStorage.getItem('isAdmin') === 'true';

function updateNav() {
    const nav = document.getElementById('navbar');
    if(!nav) return;

    let commonLinks = `
        <a href="index.html">หน้าแรก</a>
        <a href="about.html">ผู้จัดทำ</a>
    `;

    let extraLinks = '';
    if (isAdmin) {
        extraLinks = `
            <a href="admin.html" style="color: #e91e63; font-weight: bold; border: 1px solid #e91e63; padding: 5px 10px; border-radius: 5px;">👑 จัดการร้านค้า</a>
            <a href="#" onclick="logoutUser()" style="color: #ff4444; font-size: 0.9rem;">ออกจากระบบ</a>
        `;
    } else if (isLoggedIn) {
        extraLinks = `
            <a href="cart.html" class="cart-icon-container">
                <i class="fas fa-shopping-cart"></i>
                <span class="cart-badge" id="nav-cart-count">0</span>
            </a>
            <span class="user-badge" style="color: #fff; border: 1px solid #2196F3; padding: 5px 10px; border-radius: 20px;">👤 ${currentUser}</span>
            <a href="#" onclick="logoutUser()" style="color: #ff4444; font-size: 0.9rem;">ออกจากระบบ</a>
        `;
    } else {
        extraLinks = `
            <a href="cart.html" class="cart-icon-container">
                <i class="fas fa-shopping-cart"></i>
                <span class="cart-badge" id="nav-cart-count">0</span>
            </a>
            <a href="login.html" style="color: #2196F3;">เข้าสู่ระบบ</a>
            <a href="register.html" style="color: #e91e63;">สมัครสมาชิก</a>
            <a href="admin_login.html" style="opacity: 0.5; font-size: 0.8rem; margin-left: 5px;">Admin</a>
        `;
    }

    nav.innerHTML = commonLinks + extraLinks;
    updateCartCount();
    highlightCurrentPage();
}

function highlightCurrentPage() {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const links = document.querySelectorAll('#navbar a');
    links.forEach(link => {
        if(link.getAttribute('href') === currentPage) link.classList.add('active');
    });
}

function updateCartCount() {
    function getCartKey() {
        const user = localStorage.getItem("currentUser");
        return user ? `cart_${user}` : "cart_guest";
    }
    const cart = JSON.parse(localStorage.getItem(getCartKey())) || [];
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const badge = document.getElementById('nav-cart-count');
    if(badge) badge.innerText = count;
}

function logoutUser() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('isAdmin');
    alert('ออกจากระบบเรียบร้อย');
    window.location.href = 'index.html';
}

/* ===== 3. แสดงสินค้า (Render Products) ===== */
function renderProducts(category = 'all') {
    const container = document.getElementById('products');
    if (!container) return;

    container.innerHTML = '';
    const filtered = category === 'all' ? products : products.filter(p => p.category === category);

    // Update Filter Buttons
    const btns = document.querySelectorAll('.filter-btn');
    btns.forEach(b => {
        b.classList.remove('active');
        if(category === 'all' && b.innerText.includes('ทั้งหมด')) b.classList.add('active');
        if(category === 'shirt' && b.innerText.includes('เสื้อ')) b.classList.add('active');
        if(category === 'pants' && b.innerText.includes('กางเกง')) b.classList.add('active');
        if(category === 'hat' && b.innerText.includes('หมวก')) b.classList.add('active');
    });

    if (filtered.length === 0) {
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: #888; padding: 50px;">ไม่มีสินค้าในหมวดหมู่นี้</div>';
        return;
    }

    filtered.forEach(p => {
        const div = document.createElement('div');
        div.className = 'product';
        div.onclick = () => openModal(p.id);
        
        let imgUrl = p.image || "https://via.placeholder.com/300x300?text=No+Image";

        div.innerHTML = `
            <img src="${imgUrl}" alt="${p.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/300x300?text=Error'">
            <div class="product-info">
                <h3>${p.name}</h3>
                <p>฿${p.price.toLocaleString()}</p>
            </div>
        `;
        container.appendChild(div);
    });
}

function filterProducts(cat) {
    renderProducts(cat);
}

/* ===== 4. Modal Popup Logic ===== */
function openModal(id) {
    const p = products.find(product => product.id == id);
    if (!p) return;
    
    currentProduct = p;
    let imgUrl = p.image || "https://via.placeholder.com/300x300?text=No+Image";

    document.getElementById('modalImg').src = imgUrl;
    document.getElementById('modalTitle').innerText = p.name;
    document.getElementById('modalPrice').innerText = '฿' + p.price.toLocaleString();
    document.getElementById('modalQty').value = 1;
    
    // ซ่อนทุก Options ก่อน
    document.getElementById('opt-shirt').style.display = 'none';
    document.getElementById('opt-pants').style.display = 'none';
    document.getElementById('opt-hat').style.display = 'none';

    // แสดง Option ตามหมวดหมู่
    if (p.category === 'shirt') {
        document.getElementById('opt-shirt').style.display = 'block';
    } else if (p.category === 'pants') {
        document.getElementById('opt-pants').style.display = 'block';
    } else if (p.category === 'hat') {
        document.getElementById('opt-hat').style.display = 'block';
    }

    document.getElementById('productModal').classList.add('active');
}

function closeModal(e) {
    if (e.target.classList.contains('modal-overlay') || e.target.classList.contains('modal-close')) {
        document.getElementById('productModal').classList.remove('active');
    }
}

function addToCartFromModal() {
    const qty = parseInt(document.getElementById('modalQty').value);
    if(qty < 1) return alert('จำนวนต้องมากกว่า 0');

    let variant = ""; // เก็บค่า Size หรือ สี หรือ เอว/ยาว

    // ดึงค่าตามหมวดหมู่
    if (currentProduct.category === 'shirt') {
        variant = "Size: " + document.getElementById('size-shirt').value;
    } else if (currentProduct.category === 'pants') {
        const waist = document.getElementById('size-pants-waist').value;
        const length = document.getElementById('size-pants-length').value;
        variant = `Waist: ${waist} / Length: ${length}`;
    } else if (currentProduct.category === 'hat') {
        variant = "Color: " + document.getElementById('size-hat-color').value;
    } else {
        variant = "Free Size";
    }

    const user = localStorage.getItem("currentUser");
    const cartKey = user ? `cart_${user}` : "cart_guest";
    let userCart = JSON.parse(localStorage.getItem(cartKey)) || [];

    // เช็คสินค้าซ้ำ (เช็ค id และ variant เดียวกัน)
    const existing = userCart.find(item => item.id === currentProduct.id && item.size === variant);
    
    if (existing) {
        existing.qty += qty;
    } else {
        userCart.push({ 
            ...currentProduct, 
            size: variant, // ใช้ฟิลด์ size เก็บค่า variant เพื่อให้แสดงผลในหน้า Cart ได้เลย
            qty: qty 
        });
    }

    localStorage.setItem(cartKey, JSON.stringify(userCart));
    document.getElementById('productModal').classList.remove('active');
    updateCartCount();
    alert(`✅ เพิ่ม ${currentProduct.name} ลงตะกร้าเรียบร้อย!`);
}

document.addEventListener('DOMContentLoaded', () => {
    updateNav();
    if (document.getElementById('products')) renderProducts();
});