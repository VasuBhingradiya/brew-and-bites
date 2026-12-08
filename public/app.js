// BREW & BITES frontend - customer + admin (mobile-first, no framework)
let SETTINGS = {}, MENU = [], cart = {}, activeCat = 'All';
let ADMIN_TOKEN = sessionStorage.getItem('bb_admin_token') || '';
const PHOTO = {Coffee:'latte.jpg',Tea:'tea.jpg',Pizza:'pizza.jpg',Burgers:'burger.jpg',Sandwiches:'sandwich.jpg',Pasta:'pasta.jpg',Fries:'fries.jpg',Desserts:'dessert.jpg',Beverages:'colddrink.jpg'};
const ITEM_PHOTO = {'Classic Cappuccino':'latte.jpg','Cafe Latte':'coffee.jpg','Classic Cold Coffee':'colddrink.jpg','Hazelnut Frappe':'frappe.jpg','Masala Tea':'masala-tea.jpg','Green Tea':'green-tea.jpg','Margherita Pizza':'pizza.jpg','Paneer Makhani Pizza':'pizza-paneer.jpg','Farm House Pizza':'pizza-farm.jpg','Veg Burger':'burger.jpg','Aloo Tikki Burger':'burger-aloo.jpg','Paneer Tikka Sandwich':'sandwich.jpg','Peri Peri Paneer Sandwich':'sandwich-peri.jpg','White Sauce Pasta':'pasta-white.jpg','Cheese Alfredo Pasta':'pasta-alfredo.jpg','Classic French Fries':'fries.jpg','Cheese Loaded Fries':'fries-cheese.jpg','Chocolate Shake':'shake-choc.jpg','Kitkat Shake':'shake-kitkat.jpg','Oreo Shake':'shake.jpg','Virgin Mojito':'mojito.jpg','Cold Drink':'cola.jpg'};
const photoOf = m => '/images/' + (ITEM_PHOTO[m.name] || PHOTO[m.category] || 'coffee.jpg');
const $ = s => document.querySelector(s);
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const params = new URLSearchParams(location.search);
let tableNo = Number(params.get('table')) || 1;

async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (ADMIN_TOKEN) headers['Authorization'] = 'Bearer ' + ADMIN_TOKEN;
  const r = await fetch(path, { headers, ...opts });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong');
  return d;
}
function show(view) {
  ['home','order','track','admin'].forEach(v => $('#view-' + v).classList.toggle('hidden', v !== view));
  document.querySelectorAll('.navbtn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  if (view === 'admin') showAdmin();
  window.scrollTo({ top: 0 });
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
$('#staffLoginLink').addEventListener('click', e => { e.preventDefault(); show('admin'); });
$('#heroMenuBtn').addEventListener('click', () => show('order'));

async function boot() {
  const d = await api('/api/bootstrap');
  SETTINGS = d.settings; MENU = d.menu;
  $('#brandName').textContent = SETTINGS.cafeName;
  $('#footName').textContent = SETTINGS.cafeName;
  $('#footAddr').textContent = SETTINGS.address;
  $('#footPhone').textContent = SETTINGS.phone;
  $('#footHours').textContent = SETTINGS.hours;
  $('#heroHours').textContent = SETTINGS.hours;
  if ($('#visitAddr')) { $('#visitAddr').textContent = SETTINGS.address; $('#visitPhone').textContent = SETTINGS.phone; $('#visitHours').textContent = SETTINGS.hours; }
  const sel = $('#tableSelect');
  for (let i = 1; i <= (SETTINGS.tables || 8); i++) sel.innerHTML += `<option value="${i}" ${i === tableNo ? 'selected' : ''}>Table ${i}</option>`;
  sel.addEventListener('change', () => tableNo = Number(sel.value));
  renderFeatured(); renderCats(); renderMenu();
}
function renderFeatured() {
  $('#featuredRow').innerHTML = MENU.filter(m => m.featured && m.available).map(m =>
    `<div class="fcard"><img src="${photoOf(m)}" alt="${m.name}" loading="lazy"><div class="fbody"><strong>${m.name}</strong><p class="muted">${m.desc}</p><p class="price">from ${money(m.variants[0].price)}</p><button class="addbtn" onclick="openVariants('${m.id}')">ADD +</button></div></div>`).join('');
}
function renderCats() {
  const cats = ['All', ...new Set(MENU.map(m => m.category))];
  $('#catBar').innerHTML = cats.map(c => `<button class="${c === activeCat ? 'active' : ''}" onclick="setCat('${c}')">${c}</button>`).join('');
}
window.setCat = c => { activeCat = c; renderCats(); renderMenu(); };
function qtyOf(id, variant) { const k = id + '|' + variant; return cart[k] ? cart[k].qty : 0; }
function renderMenu() {
  const q = ($('#searchBox').value || '').toLowerCase();
  const cats = [...new Set(MENU.map(m => m.category))].filter(c => activeCat === 'All' || c === activeCat);
  $('#menuList').innerHTML = cats.map(cat => {
    const items = MENU.filter(m => m.category === cat && m.available && m.name.toLowerCase().includes(q));
    if (!items.length) return '';
    return `<h3 class="cat-title">${cat}</h3>` + items.map(m => {
      const inCart = Object.keys(cart).filter(k => k.startsWith(m.id + '|'));
      const control = m.variants.length > 1
        ? `<button class="addbtn" onclick="openVariants('${m.id}')">${inCart.length ? 'Added ✓ Change' : 'Select Options'}</button>`
        : (qtyOf(m.id, m.variants[0].label) > 0
          ? `<div class="stepper"><button onclick="changeQty('${m.id}','${m.variants[0].label}',-1)">−</button><b>${qtyOf(m.id, m.variants[0].label)}</b><button onclick="changeQty('${m.id}','${m.variants[0].label}',1)">+</button></div>`
          : `<button class="addbtn" onclick="changeQty('${m.id}','${m.variants[0].label}',1)">ADD +</button>`);
      return `<div class="item"><img class="thumb" src="${photoOf(m)}" alt="${m.name}" loading="lazy"><div class="grow"><h4>${m.veg ? '<span class="vegmark"></span>' : ''}${m.name}</h4><p>${m.desc}</p><p class="price">${m.variants.length > 1 ? 'from ' : ''}${money(m.variants[0].price)}</p></div><div>${control}</div></div>`;
    }).join('');
  }).join('') || '<p class="muted" style="padding:0 16px">No items found.</p>';
  renderCart();
}
window.openVariants = id => {
  const m = MENU.find(x => x.id === id);
  $('#variantTitle').textContent = m.name + ' — choose size';
  $('#variantOptions').innerHTML = m.variants.map(v =>
    `<div class="variant-opt"><span>${v.label} — <b>${money(v.price)}</b></span>
     ${qtyOf(id, v.label) > 0
       ? `<span class="stepper"><button onclick="changeQty('${id}','${v.label}',-1);openVariants('${id}')">−</button><b>${qtyOf(id, v.label)}</b><button onclick="changeQty('${id}','${v.label}',1);openVariants('${id}')">+</button></span>`
       : `<button class="addbtn" onclick="changeQty('${id}','${v.label}',1);openVariants('${id}')">ADD +</button>`}</div>`).join('');
  $('#variantModal').classList.remove('hidden');
};
$('#variantClose').addEventListener('click', () => { $('#variantModal').classList.add('hidden'); renderMenu(); });
window.changeQty = (id, variant, d) => {
  const k = id + '|' + variant, m = MENU.find(x => x.id === id), v = m.variants.find(x => x.label === variant);
  if (!cart[k]) cart[k] = { id, name: m.name, variant, price: v.price, qty: 0 };
  cart[k].qty += d; if (cart[k].qty <= 0) delete cart[k];
  renderMenu();
};
function renderCart() {
  const items = Object.values(cart);
  $('#cartCount').textContent = items.length ? `(${items.reduce((s, i) => s + i.qty, 0)} items)` : '';
  $('#cartItems').innerHTML = items.length
    ? items.map(i => `<p>${i.name} (${i.variant}) × ${i.qty} — <b>${money(i.price * i.qty)}</b></p>`).join('')
    : '<p class="muted">Your cart is empty. Add something tasty.</p>';
  $('#cartTotal').textContent = money(items.reduce((s, i) => s + i.price * i.qty, 0));
  const bar = $('#stickyBar');
  if (items.length) {
    const n = items.reduce((s, i) => s + i.qty, 0);
    const t = items.reduce((s, i) => s + i.price * i.qty, 0);
    $('#stickyText').textContent = n + (n === 1 ? ' item' : ' items') + '  •  ' + money(t);
    bar.classList.remove('hidden');
  } else bar.classList.add('hidden');
}
$('#searchBox').addEventListener('input', renderMenu);
$('#stickyBtn').addEventListener('click', () => $('#cartBox').scrollIntoView({ behavior: 'smooth', block: 'center' }));

$('#placeOrderBtn').addEventListener('click', async () => {
  const msg = $('#orderMsg');
  try {
    const items = Object.values(cart).map(i => ({ id: i.id, variant: i.variant, qty: i.qty }));
    const d = await api('/api/orders', { method: 'POST', body: JSON.stringify({
      items, table: tableNo, name: $('#custName').value.trim(),
      mobile: $('#custMobile').value.trim(), instructions: $('#custInstr').value.trim(),
      guests: Number($('#custGuests').value) || 1 }) });
    cart = {}; renderMenu();
    msg.textContent = `✅ Order placed! Order for Table ${d.order.table} • Total ${money(d.order.total)} • Stamps: ${d.customer.stamps}${d.customer.rewardReady ? ' Your 5th coffee reward is READY!' : ''}`;
  } catch (e) { msg.textContent = '⚠️ ' + e.message; }
});
$('#callWaiterBtn').addEventListener('click', async () => {
  await api('/api/waiter', { method: 'POST', body: JSON.stringify({ table: tableNo }) });
  alert(`Waiter called for Table ${tableNo}. Help is coming!`);
});
$('#trackBtn').addEventListener('click', async () => {
  const d = await api('/api/orders/track?mobile=' + encodeURIComponent($('#trackMobile').value.trim()));
  $('#trackList').innerHTML = d.orders.length ? d.orders.map(o =>
    `<div class="ordercard"><b>Table ${o.table}</b> • ${money(o.total)} • Status: <b>${o.status}</b><br>${o.items.map(i => `${i.name} (${i.variant}) × ${i.qty}`).join(', ')}<br><span class="muted">${new Date(o.createdAt).toLocaleString('en-IN')}</span></div>`).join('')
    : '<p class="muted">No orders found for this number yet.</p>';
});

// ---------------- ADMIN (login-gated) ----------------
function showLogin() {
  $('#adminLogin').classList.remove('hidden');
  $('#adminDash').classList.add('hidden');
}
async function showAdmin() {
  if (!ADMIN_TOKEN) return showLogin();
  try { await loadAdmin(); $('#adminLogin').classList.add('hidden'); $('#adminDash').classList.remove('hidden'); }
  catch (e) { ADMIN_TOKEN = ''; sessionStorage.removeItem('bb_admin_token'); showLogin(); }
}
$('#loginBtn').addEventListener('click', async () => {
  const msg = $('#loginMsg');
  try {
    const d = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({
      username: $('#loginUser').value.trim(), password: $('#loginPass').value }) });
    ADMIN_TOKEN = d.token; sessionStorage.setItem('bb_admin_token', d.token);
    $('#loginPass').value = ''; msg.textContent = '';
    await showAdmin();
  } catch (e) { msg.textContent = '⚠️ ' + e.message; }
});
$('#loginPass').addEventListener('keydown', e => { if (e.key === 'Enter') $('#loginBtn').click(); });
$('#logoutBtn').addEventListener('click', () => {
  ADMIN_TOKEN = ''; sessionStorage.removeItem('bb_admin_token'); showLogin();
});
$('#changePassBtn').addEventListener('click', async () => {
  const msg = $('#passMsg');
  try {
    await api('/api/admin/change-password', { method: 'POST', body: JSON.stringify({
      current: $('#curPass').value, next: $('#newPass').value }) });
    $('#curPass').value = $('#newPass').value = '';
    msg.textContent = '✅ Password changed. Remember it — the old one will not work anymore.';
  } catch (e) { msg.textContent = '⚠️ ' + e.message; }
});
const STATUSES = ['Pending','Confirmed','Preparing','Ready','Served','Completed','Cancelled'];
async function loadAdmin() {
  const d = await api('/api/admin');
  window._admin = d;
  $('#statGrid').innerHTML =
    [['Today Orders', d.stats.todayOrders], ['Today Revenue', money(d.stats.todayRevenue)],
     ['Customers', d.stats.totalCustomers], ['Repeat Rate', d.stats.repeatRate + '%'],
     ['Top Item', d.stats.topItems[0] ? d.stats.topItems[0].name : '—']]
    .map(([k, v]) => `<div class="stat"><span class="muted">${k}</span><b>${v}</b></div>`).join('');
  $('#waiterList').innerHTML = d.waiterCalls.filter(w => !w.done).map(w =>
    `<div class="ordercard">🙋 Table ${w.table} needs help — ${new Date(w.createdAt).toLocaleTimeString('en-IN')} <button class="btn small primary" onclick="waiterDone('${w.id}')">Done</button></div>`).join('') || '<p class="muted">No pending calls.</p>';
  $('#adminOrders').innerHTML = d.orders.map(o =>
    `<div class="ordercard"><b>Table ${o.table}</b> • ${o.name} (${o.mobile}) • <b>${money(o.total)}</b><br>
     ${o.items.map(i => `${i.name} (${i.variant}) × ${i.qty}`).join(', ')}<br>
     ${o.instructions ? 'Note: ' + o.instructions + '<br>' : ''}<span class="muted">${new Date(o.createdAt).toLocaleString('en-IN')} • Guests: ${o.guests}</span><br>
     Status: <span class="pill st-${o.status}">${o.status}</span> <select onchange="setStatus('${o.id}', this.value)">${STATUSES.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('') || '<p class="muted">No orders yet.</p>';
  $('#customerList').innerHTML = d.customers.map(c =>
    `<div class="custcard"><b>${c.name}</b> (${c.mobile}) • Visits: ${c.visits} • Spent: ${money(c.totalSpent)} • Stamps: ${'☕'.repeat(Math.min(c.stamps, 5))} ${c.rewardReady ? '🎉 Reward ready!' : ''}<br><span class="muted">Last visit: ${c.lastVisit ? new Date(c.lastVisit).toLocaleDateString('en-IN') : '—'}</span></div>`).join('') || '<p class="muted">No customers yet.</p>';
  $('#comeBackList').innerHTML = d.comeBack.map(c => {
    const text = encodeURIComponent((d.settings.offerMessage || '').replace('{name}', c.name));
    return `<div class="custcard"><b>${c.name}</b> (${c.mobile}) — last visit ${new Date(c.lastVisit).toLocaleDateString('en-IN')}
      <a class="btn small primary" target="_blank" href="https://wa.me/${c.mobile.length === 10 ? '91' + c.mobile : c.mobile}?text=${text}">WhatsApp Offer</a></div>`;
  }).join('') || '<p class="muted">Nobody is away 21+ days yet. This list fills up automatically.</p>';
  $('#adminMenu').innerHTML = d.menu.map(m =>
    `<div class="admin-item"><img class="admin-thumb" src="${photoOf(m)}" alt="">
     <div class="grow"><b>${m.name}</b><span class="muted"> (${m.category}) — ${m.variants.map(v => v.label + ' ' + money(v.price)).join(', ')}</span></div>
     <label class="price-edit">&#8377; <input type="number" id="price-${m.id}" value="${m.variants[0].price}"></label>
     <button class="btn small primary" onclick="savePrice('${m.id}')">Save</button>
     <button class="btn small ghost" onclick="toggleAvail('${m.id}', ${!m.available})">${m.available ? 'Hide' : 'Show'}</button>
     <button class="btn small danger" onclick="deleteItem('${m.id}')">Delete</button></div>`).join('');
  $('#setName').value = d.settings.cafeName; $('#setPhone').value = d.settings.phone;
  $('#setWhats').value = d.settings.whatsapp; $('#setHours').value = d.settings.hours;
  $('#qrList').innerHTML = Array.from({ length: d.settings.tables || 8 }, (_, i) => i + 1).map(t =>
    `<div class="qrrow"><span><b>Table ${t}</b> — ${location.origin}/?table=${t}</span>
     <img alt="QR Table ${t}" width="72" height="72" src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(location.origin + '/?table=' + t)}"></div>`).join('');
}
window.savePrice = async id => {
  const m = window._admin.menu.find(x => x.id === id);
  const p = Number(document.getElementById('price-' + id).value);
  if (!p || p <= 0) return alert('Enter a valid price');
  const variants = m.variants.map((v, i) => i === 0 ? { ...v, price: p } : v);
  await api(`/api/menu/${id}`, { method: 'PATCH', body: JSON.stringify({ variants }) });
  loadAdmin();
};
document.querySelectorAll('.tabbtn').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tabbtn').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.adminpanel').forEach(p => p.classList.toggle('hidden', p.id !== 'tab-' + b.dataset.tab));
}));
window.setStatus = async (id, status) => { await api(`/api/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); loadAdmin(); };
window.waiterDone = async id => { await api('/api/waiter/done', { method: 'POST', body: JSON.stringify({ id }) }); loadAdmin(); };
window.toggleAvail = async (id, available) => { await api(`/api/menu/${id}`, { method: 'PATCH', body: JSON.stringify({ available }) }); boot(); loadAdmin(); };
window.deleteItem = async id => { if (confirm('Delete this item?')) { await api(`/api/menu/${id}`, { method: 'DELETE' }); boot(); loadAdmin(); } };
$('#addItemBtn').addEventListener('click', async () => {
  await api('/api/menu', { method: 'POST', body: JSON.stringify({
    name: $('#newName').value.trim(), category: $('#newCat').value.trim() || 'Coffee',
    price: Number($('#newPrice').value) || 0, desc: $('#newDesc').value.trim(), veg: $('#newVeg').checked }) });
  $('#newName').value = $('#newPrice').value = $('#newDesc').value = '';
  boot(); loadAdmin();
});
$('#saveSettingsBtn').addEventListener('click', async () => {
  await api('/api/settings', { method: 'PATCH', body: JSON.stringify({
    cafeName: $('#setName').value, phone: $('#setPhone').value,
    whatsapp: $('#setWhats').value, hours: $('#setHours').value }) });
  boot(); alert('Settings saved — the customer site is updated.');
});
setInterval(() => { if (!$('#adminDash').classList.contains('hidden')) loadAdmin(); }, 5000);
boot().then(() => { if (location.hash === '#admin') show('admin'); else if (params.get('table')) show('order'); });
