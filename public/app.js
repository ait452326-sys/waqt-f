const API = '/api';
const money = value => `Rs. ${Number(value || 0).toLocaleString('en-PK')}`;
const state = { products: [], cart: JSON.parse(localStorage.getItem('waqt_cart') || '[]'), token: localStorage.getItem('waqt_token') || '', user: JSON.parse(localStorage.getItem('waqt_user') || 'null'), category: 'All', authMode: 'login' };
const $ = id => document.getElementById(id);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}), ...(options.headers || {}) };
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong.');
  return data;
}
function toast(message) { const el = $('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2600); }
function saveCart() { localStorage.setItem('waqt_cart', JSON.stringify(state.cart)); renderCart(); }
function renderProducts() {
  const search = $('searchInput').value.trim().toLowerCase();
  const sort = $('sortSelect').value;
  let products = state.products.filter(p => (state.category === 'All' || p.category === state.category) && (!search || `${p.name} ${p.description}`.toLowerCase().includes(search)));
  if (sort === 'price-low') products.sort((a,b) => a.price-b.price);
  if (sort === 'price-high') products.sort((a,b) => b.price-a.price);
  $('productGrid').innerHTML = products.length ? products.map(p => `
    <article class="product-card"><div class="product-image" data-view="${p.id}"><img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.src='assets/waqt-watch-collection.png'"><span class="product-tag">${p.stock > 0 ? escapeHtml(p.category) : 'Sold out'}</span></div>
    <div class="product-info"><div><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description || 'Considered design for every day.')}</p></div><div class="product-price">${money(p.price)}</div></div>
    <div class="product-actions"><button data-add="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>${p.stock > 0 ? 'Add to bag' : 'Out of stock'}</button><button data-view="${p.id}">Details</button></div></article>`).join('') : '<div class="empty-state">No watches found. Try another search.</div>';
}
async function loadProducts() { try { const data = await api('/products'); state.products = data.products; renderProducts(); } catch (err) { $('productGrid').innerHTML = `<div class="empty-state">${escapeHtml(err.message)}<br><br>Check your API and MySQL setup.</div>`; } }
function renderCart() {
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  $('cartCount').textContent = count; $('drawerCount').textContent = `(${count})`; $('cartSubtotal').textContent = money(subtotal); $('checkoutTotal').textContent = money(subtotal);
  $('cartItems').innerHTML = state.cart.length ? state.cart.map(item => `<div class="cart-row"><img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}"><div><h4>${escapeHtml(item.name)}</h4><p>${money(item.price)}</p><div class="qty-control"><button data-qty="${item.id}" data-change="-1">−</button><span>${item.quantity}</span><button data-qty="${item.id}" data-change="1" ${item.quantity >= item.stock ? 'disabled' : ''}>+</button></div></div><button class="remove-item" data-remove="${item.id}">Remove</button></div>`).join('') : '<div class="empty-state">Your bag is waiting for something timeless.</div>';
  $('checkoutBtn').disabled = !state.cart.length;
}
function openCart(open) { $('cartDrawer').classList.toggle('open', open); $('cartOverlay').classList.toggle('show', open); }
function openModal(id, open) { $(id).classList.toggle('show', open); }
function updateAccount() { $('accountBtn').textContent = state.user ? `Hi, ${state.user.name.split(' ')[0]}` : 'Sign in'; }
function showAuth(mode) { state.authMode = mode; $('authTitle').textContent = mode === 'login' ? 'Sign in' : 'Create account'; $('authSubmit').textContent = mode === 'login' ? 'Sign in' : 'Create account'; $('nameField').classList.toggle('hidden', mode === 'login'); $('nameField').querySelector('input').required = mode === 'register'; $('authSwitch').innerHTML = mode === 'login' ? 'New here? <button type="button">Create an account</button>' : 'Already have an account? <button type="button">Sign in</button>'; $('authMessage').textContent = ''; openModal('authModal', true); }
$('authSwitch').addEventListener('click', () => showAuth(state.authMode === 'login' ? 'register' : 'login'));
$('authForm').addEventListener('submit', async event => { event.preventDefault(); const form = new FormData(event.currentTarget); const body = Object.fromEntries(form.entries()); try { const data = await api(`/auth/${state.authMode}`, { method: 'POST', body: JSON.stringify(body) }); state.token = data.token; state.user = data.user; localStorage.setItem('waqt_token', state.token); localStorage.setItem('waqt_user', JSON.stringify(state.user)); updateAccount(); openModal('authModal', false); toast(`Welcome${state.user.name ? `, ${state.user.name.split(' ')[0]}` : ''}!`); } catch (err) { $('authMessage').textContent = err.message; } });
$('accountBtn').addEventListener('click', () => { if (state.user) { if (confirm('Log out of your WAQT account?')) { state.token = ''; state.user = null; localStorage.removeItem('waqt_token'); localStorage.removeItem('waqt_user'); updateAccount(); toast('You have been logged out.'); } } else showAuth('login'); });
$('cartOpen').addEventListener('click', () => openCart(true)); $('cartClose').addEventListener('click', () => openCart(false)); $('cartOverlay').addEventListener('click', () => openCart(false));
document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', () => openModal(btn.dataset.close, false)));
document.querySelectorAll('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.classList.remove('show'); }));
$('categoryTabs').addEventListener('click', e => { const btn = e.target.closest('button[data-category]'); if (!btn) return; state.category = btn.dataset.category; document.querySelectorAll('#categoryTabs button').forEach(b => b.classList.toggle('active', b === btn)); renderProducts(); });
$('searchInput').addEventListener('input', renderProducts); $('sortSelect').addEventListener('change', renderProducts);
$('productGrid').addEventListener('click', e => { const add = e.target.closest('[data-add]'); if (add) { const p = state.products.find(item => item.id === Number(add.dataset.add)); if (!p || p.stock < 1) return; const existing = state.cart.find(item => item.id === p.id); if (existing) { if (existing.quantity >= p.stock) return toast('You have reached the available stock.'); existing.quantity++; } else state.cart.push({ id:p.id, name:p.name, price:p.price, image_url:p.image_url, stock:p.stock, quantity:1 }); saveCart(); toast(`${p.name} added to your bag.`); return; } const view = e.target.closest('[data-view]'); if (view) { const p = state.products.find(item => item.id === Number(view.dataset.view)); if (p) toast(`${p.name} · ${money(p.price)} · ${p.stock ? `${p.stock} available` : 'Out of stock'}`); } });
$('cartItems').addEventListener('click', e => { const remove = e.target.closest('[data-remove]'); if (remove) state.cart = state.cart.filter(item => item.id !== Number(remove.dataset.remove)); const qty = e.target.closest('[data-qty]'); if (qty) { const item = state.cart.find(i => i.id === Number(qty.dataset.qty)); if (item) { item.quantity += Number(qty.dataset.change); if (item.quantity < 1) state.cart = state.cart.filter(i => i.id !== item.id); if (item.quantity > item.stock) item.quantity = item.stock; } } saveCart(); });
$('checkoutBtn').addEventListener('click', () => { if (!state.cart.length) return; if (!state.token) { openCart(false); showAuth('login'); toast('Please sign in before checkout.'); return; } openCart(false); openModal('checkoutModal', true); });
$('checkoutForm').addEventListener('submit', async e => { e.preventDefault(); const form = Object.fromEntries(new FormData(e.currentTarget).entries()); const body = { ...form, items: state.cart.map(i => ({ product_id:i.id, quantity:i.quantity })) }; $('checkoutMessage').textContent = 'Placing your order…'; try { const result = await api('/orders', { method:'POST', body:JSON.stringify(body) }); state.cart = []; saveCart(); openModal('checkoutModal', false); e.currentTarget.reset(); toast(`Order #${result.order_id} placed. Thank you!`); await loadProducts(); } catch (err) { $('checkoutMessage').textContent = err.message; } });
$('mobileMenu').addEventListener('click', () => { document.querySelector('nav').style.display = document.querySelector('nav').style.display === 'flex' ? 'none' : 'flex'; document.querySelector('nav').style.position='absolute'; document.querySelector('nav').style.top='68px'; document.querySelector('nav').style.left='0'; document.querySelector('nav').style.right='0'; document.querySelector('nav').style.padding='20px'; document.querySelector('nav').style.background='var(--paper)'; document.querySelector('nav').style.flexDirection='column'; });
updateAccount(); renderCart(); loadProducts();
