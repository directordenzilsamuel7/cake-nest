// ===== CAKE NEST BAKESHOP - SHARED UTILITIES =====

const API = 'http://localhost:3000/api';

// ===== AUTH HELPERS =====
const Auth = {
  getToken: () => localStorage.getItem('cn_token'),
  getUser: () => {
    const u = localStorage.getItem('cn_user');
    return u ? JSON.parse(u) : null;
  },
  setAuth: (token, user) => {
    localStorage.setItem('cn_token', token);
    localStorage.setItem('cn_user', JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem('cn_token');
    localStorage.removeItem('cn_user');
  },
  isLoggedIn: () => !!localStorage.getItem('cn_token'),
  isAdmin: () => {
    const u = Auth.getUser();
    return u && u.role === 'admin';
  }
};

// ===== API REQUEST =====
async function apiRequest(endpoint, method = 'GET', body = null, auth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) headers['Authorization'] = `Bearer ${Auth.getToken()}`;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${API}${endpoint}`, opts);
  const data = await res.json();

  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✅', error: '❌', info: '🎂', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || '🎂'}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ===== CART COUNT UPDATE =====
async function updateCartCount() {
  if (!Auth.isLoggedIn() || Auth.isAdmin()) return;
  try {
    const items = await apiRequest('/cart', 'GET', null, true);
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const badges = document.querySelectorAll('.cart-count');
    badges.forEach(b => { b.textContent = count; b.style.display = count > 0 ? 'flex' : 'none'; });
  } catch (e) {
    // silently fail
  }
}

// ===== FORMAT PRICE =====
function formatPrice(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

// ===== FORMAT DATE =====
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ===== HEADER RENDER =====
function renderHeader({ activePage = '' } = {}) {
  const user = Auth.getUser();
  const isLoggedIn = Auth.isLoggedIn();

  const headerEl = document.getElementById('main-header');
  if (!headerEl) return;

  const categories = ['All', 'Classic', 'Chocolate', 'Fruit'];
  const catLinks = categories.map(c =>
    `<li><a href="products.html?category=${c}" class="${activePage === c ? 'active' : ''}">${c}</a></li>`
  ).join('');

  let authHtml = '';
  if (isLoggedIn && !Auth.isAdmin()) {
    authHtml = `
      <a href="my-orders.html" class="btn-icon ghost">📦 Orders</a>
      <a href="cart.html" class="btn-icon primary" style="position:relative">
        🛒 Cart <span class="cart-count" style="display:none">0</span>
      </a>
      <button onclick="logout()" class="btn-icon outline">Logout</button>
    `;
  } else if (isLoggedIn && Auth.isAdmin()) {
    authHtml = `
      <a href="admin-dashboard.html" class="btn-icon primary">⚙️ Dashboard</a>
      <button onclick="logout()" class="btn-icon outline">Logout</button>
    `;
  } else {
    authHtml = `
      <a href="login.html" class="btn-icon ghost">Login</a>
      <a href="register.html" class="btn-icon primary">Sign Up</a>
      <a href="cart.html" class="btn-icon outline" style="position:relative">
        🛒 Cart <span class="cart-count" style="display:none">0</span>
      </a>
    `;
  }

  headerEl.innerHTML = `
    <div class="announcement-bar">
      <span>🎂 Fresh Baked Daily</span>
      <span>🚚 Free Delivery on orders above ₹1500</span>
      <span>⭐ Premium Quality Guaranteed</span>
    </div>
    <header>
      <div class="header-inner">
        <a href="index.html" class="logo">
          <div class="logo-icon">🎂</div>
          <div class="logo-text">
            <strong>Cake Nest</strong>
            <span>BakeShop</span>
          </div>
        </a>
        <div class="search-bar">
          <input type="text" id="search-input" placeholder="Search for cakes, flavours..." />
          <button class="search-btn" onclick="doSearch()">🔍</button>
        </div>
        <div class="header-actions">${authHtml}</div>
      </div>
    </header>
    <nav class="category-nav">
      <ul>${catLinks}</ul>
    </nav>
  `;

  // Search on enter
  const si = document.getElementById('search-input');
  if (si) si.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });

  updateCartCount();
}

function doSearch() {
  const q = document.getElementById('search-input')?.value?.trim();
  if (q) window.location.href = `products.html?search=${encodeURIComponent(q)}`;
}

function logout() {
  Auth.clear();
  showToast('Logged out successfully!', 'info');
  setTimeout(() => window.location.href = 'index.html', 800);
}

// ===== FOOTER RENDER =====
function renderFooter() {
  const el = document.getElementById('main-footer');
  if (!el) return;
  el.innerHTML = `
    <footer>
      <div class="footer-inner">
        <div class="footer-grid">
          <div class="footer-brand">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:36px;height:36px;background:linear-gradient(135deg,var(--primary),var(--accent));border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:18px">🎂</div>
              <strong style="color:white;font-family:var(--font-display);font-size:18px">Cake Nest BakeShop</strong>
            </div>
            <p>Premium cakes baked fresh every day with the finest ingredients. Bringing joy to every celebration since 2024.</p>
          </div>
          <div class="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="index.html">Home</a></li>
              <li><a href="products.html">Our Cakes</a></li>
              <li><a href="cart.html">Cart</a></li>
              <li><a href="my-orders.html">My Orders</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Categories</h4>
            <ul>
              <li><a href="products.html?category=Classic">Classic</a></li>
              <li><a href="products.html?category=Chocolate">Chocolate</a></li>
              <li><a href="products.html?category=Fruit">Fruit</a></li>
              <li><a href="products.html?category=Custom">Custom</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Contact</h4>
            <ul>
              <li><a href="#">📞 +91 7795077384</a></li>
              <li><a href="#">✉️ hello@cakenest.in</a></li>
              <li><a href="#">📍 Bengaluru, India</a></li>
              <li><a href="#">⏰ 9 AM - 9 PM Daily</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <p>© 2024 Cake Nest BakeShop. Made with 🧡 in India.</p>
        </div>
      </div>
    </footer>
  `;
}