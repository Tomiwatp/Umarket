'use strict';
/* Umarket Store: DummyJSON products, search, filters, cart, wishlist, checkout */
const API = 'https://dummyjson.com', LIMIT = 12;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const usd = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const HEART = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/></svg>';

const state = { page: 1, total: 0, cat: '', q: '', sort: '', req: 0, cache: {}, cart: read('um_cart', {}), wish: read('um_wish', {}) };

async function api(path) {
  const res = await fetch(API + path);
  if (!res.ok) throw new Error('Request failed (' + res.status + ')');
  return res.json();
}
function toast(msg) { $('#toastB').textContent = msg; bootstrap.Toast.getOrCreateInstance($('#toast'), { delay: 2200 }).show(); }
const wasPrice = p => (p.discountPercentage > 1 ? p.price / (1 - p.discountPercentage / 100) : 0);
const stockCls = p => (p.stock === 0 ? 'out' : p.stock < 10 ? 'low' : '');
const stockTxt = p => (p.stock === 0 ? 'Out of stock' : p.stock < 10 ? 'Only ' + p.stock + ' left' : 'In stock');

/* ---------- Product grid ---------- */
function card(p) {
  state.cache[p.id] = p;
  const was = wasPrice(p);
  return `<div class="col"><article class="pcard" data-open="${p.id}" tabindex="0" aria-label="${esc(p.title)}">
    <div class="pimg"><img src="${p.thumbnail}" alt="${esc(p.title)}" loading="lazy"><button class="heart ${state.wish[p.id] ? 'on' : ''}" data-wish="${p.id}" aria-label="Save ${esc(p.title)}">${HEART}</button></div>
    <div class="pbody"><small>${esc(p.category.replace(/-/g, ' '))}</small><h3>${esc(p.title)}</h3>
    <div class="rt"><i>★</i>${(p.rating || 0).toFixed(1)}<span class="stk ${stockCls(p)}">${stockTxt(p)}</span></div>
    <div class="prr"><div><b>${usd(p.price)}</b>${was ? `<s>${usd(was)}</s>` : ''}</div><button class="add" data-add="${p.id}" aria-label="Add ${esc(p.title)} to cart" ${p.stock ? '' : 'disabled'}>+</button></div></div></article></div>`;
}
function showState(html) { $('#state').innerHTML = html; }

async function loadProducts() {
  const id = ++state.req, grid = $('#grid');
  showState(''); $('#pager').innerHTML = ''; $('#count').textContent = 'Loading products…';
  grid.innerHTML = '<div class="col"><div class="sk"></div></div>'.repeat(8);
  const qs = `limit=${LIMIT}&skip=${(state.page - 1) * LIMIT}` + (state.sort ? `&sortBy=${state.sort.split(':')[0]}&order=${state.sort.split(':')[1]}` : '');
  const path = state.q ? `/products/search?q=${encodeURIComponent(state.q)}&${qs}` : state.cat ? `/products/category/${encodeURIComponent(state.cat)}?${qs}` : `/products?${qs}`;
  try {
    const d = await api(path);
    if (id !== state.req) return; // a newer request replaced this one
    state.total = d.total;
    if (!d.products.length) {
      grid.innerHTML = '';
      showState(`<div class="msg"><h3>No products found</h3><p class="text-muted">Try a different search or category.</p><button class="btn btn-um" id="reset">Clear filters</button></div>`);
      $('#count').textContent = '0 results'; return;
    }
    grid.innerHTML = d.products.map(card).join('');
    const from = (state.page - 1) * LIMIT + 1;
    $('#count').textContent = `Showing ${from}–${from + d.products.length - 1} of ${d.total} products`;
    renderPager();
  } catch (e) {
    if (id !== state.req) return;
    grid.innerHTML = ''; $('#count').textContent = '';
    showState(`<div class="msg"><h3>We couldn’t load products</h3><p class="text-muted">${esc(e.message)}. Check your connection and try again.</p><button class="btn btn-um" id="retry">Try again</button></div>`);
  }
}
function renderPager() {
  const pages = Math.ceil(state.total / LIMIT), cur = state.page;
  if (pages < 2) return;
  const nums = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - cur) <= 1) nums.push(i);
  let html = `<li class="page-item ${cur === 1 ? 'disabled' : ''}"><button class="page-link" data-page="${cur - 1}">Previous</button></li>`;
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) html += '<li class="page-item disabled"><span class="page-link">…</span></li>'; html += `<li class="page-item ${n === cur ? 'active' : ''}"><button class="page-link" data-page="${n}" ${n === cur ? 'aria-current="page"' : ''}>${n}</button></li>`; });
  html += `<li class="page-item ${cur === pages ? 'disabled' : ''}"><button class="page-link" data-page="${cur + 1}">Next</button></li>`;
  $('#pager').innerHTML = html;
}
function goTo(page) { state.page = page; loadProducts(); $('#products').scrollIntoView({ behavior: 'smooth' }); }

async function loadCategories() {
  try {
    const list = await api('/products/categories');
    const cats = list.map(c => typeof c === 'string' ? { slug: c, name: c.replace(/-/g, ' ') } : c);
    $('#chips').innerHTML = '<button class="cb on" data-cat="">All</button>' + cats.map(c => `<button class="cb" data-cat="${esc(c.slug)}">${esc(c.name)}</button>`).join('');
    const m = cats.slice(0, 12).map(c => `<span>${esc(c.name)}</span>`).join(''); $('#marq').innerHTML = m + m;
  } catch { $('#chips').innerHTML = '<button class="cb on" data-cat="">All</button>'; }
}
async function loadHero() {
  try {
    const d = await api('/products?limit=3&sortBy=rating&order=desc&select=title,price,thumbnail');
    $('#stage').innerHTML = d.products.map(p => `<div class="fc"><img src="${p.thumbnail}" alt=""><b>${esc(p.title)}</b><small>${usd(p.price)}</small></div>`).join('');
  } catch { $('#stage').style.display = 'none'; }
}

/* ---------- Product details modal ---------- */
async function openProduct(id) {
  const body = $('#pmB'); body.innerHTML = '<div class="text-center py-5"><div class="spinner-border text-success" role="status"><span class="visually-hidden">Loading</span></div></div>';
  bootstrap.Modal.getOrCreateInstance($('#pm')).show();
  try {
    const p = await api('/products/' + id); state.cache[p.id] = p;
    const was = wasPrice(p), imgs = p.images && p.images.length ? p.images : [p.thumbnail];
    body.innerHTML = `<div class="row g-4"><div class="col-md-6"><div class="pd-img p-3"><img id="mainImg" class="w-100" src="${imgs[0]}" alt="${esc(p.title)}"></div><div class="thumbs">${imgs.map((s, i) => `<img src="${s}" alt="Photo ${i + 1}" data-img="${s}" class="${i ? '' : 'on'}">`).join('')}</div></div>
    <div class="col-md-6"><span class="chip text-capitalize">${esc(p.category.replace(/-/g, ' '))}</span><h3 class="h2 mt-2">${esc(p.title)}</h3><p class="text-muted mb-2">${p.brand ? 'by ' + esc(p.brand) + ' · ' : ''}<span class="rt d-inline-flex"><i>★</i>${(p.rating || 0).toFixed(1)}</span></p>
    <div class="d-flex align-items-baseline gap-2 mb-2"><span class="h2 m-0" style="color:#1f8a4c">${usd(p.price)}</span>${was ? `<s class="text-muted">${usd(was)}</s><span class="text-danger fw-bold">-${Math.round(p.discountPercentage)}%</span>` : ''}</div>
    <span class="stk ${stockCls(p)} rt d-inline-block mb-3" style="padding:3px 10px;border-radius:99px">${stockTxt(p)}</span><p>${esc(p.description)}</p>
    <p class="small text-muted">${esc(p.shippingInformation || '')} ${p.returnPolicy ? '· ' + esc(p.returnPolicy) : ''}</p>
    <div class="d-flex flex-wrap align-items-center gap-3 my-3"><div class="qty"><button data-pq="-1" aria-label="Decrease">−</button><b id="pq">1</b><button data-pq="1" aria-label="Increase">+</button></div><button class="btn btn-um" data-addq="${p.id}" ${p.stock ? '' : 'disabled'}>Add to cart</button><button class="btn btn-ghost" data-wish="${p.id}">Save</button></div>
    ${(p.reviews || []).slice(0, 3).map(r => `<div class="rev mb-2"><b>${esc(r.reviewerName)}</b> · ★ ${r.rating}<br>${esc(r.comment)}</div>`).join('')}</div></div>`;
  } catch (e) { body.innerHTML = `<div class="msg"><h3>Couldn’t load this product</h3><p class="text-muted">${esc(e.message)}</p><button class="btn btn-um" data-open="${id}">Try again</button></div>`; }
}

/* ---------- Cart ---------- */
const cartItems = () => Object.values(state.cart);
const subtotal = () => cartItems().reduce((s, i) => s + i.price * i.qty, 0);
const shipping = () => (subtotal() === 0 || subtotal() >= 100 ? 0 : 4.99);
function saveCart() { write('um_cart', state.cart); renderCart(); }
function addToCart(id, qty = 1) {
  const p = state.cache[id] || (state.wish[id] && { ...state.wish[id], stock: 99 }); if (!p || !p.stock) return;
  const cur = state.cart[id] ? state.cart[id].qty : 0;
  state.cart[id] = { id: p.id, title: p.title, price: p.price, thumbnail: p.thumbnail, qty: Math.min(cur + qty, p.stock) };
  saveCart(); toast('Added to cart'); const b = $('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}
function renderCart() {
  const items = cartItems(); $('#cartN').textContent = items.reduce((n, i) => n + i.qty, 0);
  const b = $('#cartB');
  if (!items.length) { b.innerHTML = '<div class="msg my-auto"><h3>Your cart is empty</h3><p class="text-muted">Add something you love and it will show up here.</p><button class="btn btn-um" data-bs-dismiss="offcanvas">Browse products</button></div>'; return; }
  b.innerHTML = items.map(i => `<div class="ci"><img src="${i.thumbnail}" alt=""><div class="flex-grow-1"><b>${esc(i.title)}</b><div class="text-muted small">${usd(i.price)} each</div><div class="qty mt-1"><button data-cq="${i.id}" data-d="-1" aria-label="Decrease quantity">−</button><b>${i.qty}</b><button data-cq="${i.id}" data-d="1" aria-label="Increase quantity">+</button></div></div><div class="text-end"><b>${usd(i.price * i.qty)}</b><br><button class="btn btn-link btn-sm text-danger p-0" data-rm="${i.id}">Remove</button></div></div>`).join('')
    + `<div class="sumbox mt-auto"><div><span>Subtotal</span><span>${usd(subtotal())}</span></div><div><span>Shipping</span><span>${shipping() ? usd(shipping()) : 'Free'}</span></div><div class="t"><span>Total</span><span>${usd(subtotal() + shipping())}</span></div></div><button class="btn btn-um w-100 mt-3" data-checkout>Proceed to checkout</button>`;
}

/* ---------- Wishlist ---------- */
function toggleWish(id) {
  const p = state.cache[id] || state.wish[id]; if (!p) return;
  if (state.wish[id]) { delete state.wish[id]; toast('Removed from wishlist'); } else { state.wish[id] = { id: p.id, title: p.title, price: p.price, thumbnail: p.thumbnail }; toast('Saved to wishlist'); }
  write('um_wish', state.wish); $$(`[data-wish="${id}"].heart`).forEach(h => h.classList.toggle('on', !!state.wish[id])); renderWish();
}
function renderWish() {
  const items = Object.values(state.wish); $('#wishN').textContent = items.length;
  $('#wishB').innerHTML = items.length ? items.map(i => `<div class="ci"><img src="${i.thumbnail}" alt=""><div class="flex-grow-1"><b>${esc(i.title)}</b><div class="text-muted small">${usd(i.price)}</div></div><div class="d-grid gap-1"><button class="btn btn-um btn-sm" data-add="${i.id}">Add</button><button class="btn btn-link btn-sm text-danger p-0" data-wish="${i.id}">Remove</button></div></div>`).join('') : '<div class="msg"><h3>Nothing saved yet</h3><p class="text-muted mb-0">Tap the heart on any product.</p></div>';
}

/* ---------- Checkout ---------- */
function renderSummary() {
  const ex = +$('#fd').value, tot = subtotal() + shipping() + ex;
  $('#cs').innerHTML = cartItems().map(i => `<div><span>${esc(i.title)} × ${i.qty}</span><span>${usd(i.price * i.qty)}</span></div>`).join('') + `<div><span>Shipping</span><span>${usd(shipping() + ex)}</span></div><div class="t"><span>Total</span><span>${usd(tot)}</span></div>`;
}
function startCheckout() {
  if (!cartItems().length) return;
  bootstrap.Offcanvas.getInstance($('#cartC'))?.hide(); renderSummary(); bootstrap.Modal.getOrCreateInstance($('#cm')).show();
}
$('#fd').addEventListener('change', renderSummary);
$('#cf').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target; f.classList.add('was-validated');
  if (!f.checkValidity()) { f.querySelector(':invalid')?.focus(); return; }
  const btn = $('#pay'); btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing…';
  setTimeout(() => { // simulated order, no real payment
    const total = subtotal() + shipping() + +$('#fd').value, id = 'UM-' + Date.now().toString(36).toUpperCase();
    $('#omB').innerHTML = `Thank you, <b>${esc($('#fn').value)}</b>. Order <b>${id}</b> for <b>${usd(total)}</b> is confirmed. A summary was sent to <b>${esc($('#fe').value)}</b>.`;
    state.cart = {}; saveCart(); f.reset(); f.classList.remove('was-validated'); btn.disabled = false; btn.textContent = 'Place order';
    bootstrap.Modal.getInstance($('#cm')).hide(); bootstrap.Modal.getOrCreateInstance($('#om')).show();
  }, 1200);
});

/* ---------- Events ---------- */
function setCat(c) { state.cat = c; state.q = ''; $('#q').value = ''; state.page = 1; $$('.cb').forEach(b => b.classList.toggle('on', b.dataset.cat === c)); loadProducts(); }
document.addEventListener('click', e => {
  const t = e.target, g = a => t.closest(`[${a}]`);
  let el;
  if ((el = g('data-wish'))) { e.stopPropagation(); toggleWish(+el.dataset.wish); }
  else if ((el = g('data-add'))) { e.stopPropagation(); addToCart(+el.dataset.add); }
  else if ((el = g('data-addq'))) addToCart(+el.dataset.addq, +$('#pq').textContent);
  else if ((el = g('data-pq'))) $('#pq').textContent = Math.max(1, +$('#pq').textContent + +el.dataset.pq);
  else if ((el = g('data-img'))) { $('#mainImg').src = el.dataset.img; $$('.thumbs img').forEach(i => i.classList.toggle('on', i === el)); }
  else if ((el = g('data-open'))) openProduct(+el.dataset.open);
  else if ((el = g('data-cat'))) setCat(el.dataset.cat);
  else if ((el = g('data-page'))) goTo(+el.dataset.page);
  else if ((el = g('data-cq'))) { const i = state.cart[el.dataset.cq]; const p = state.cache[i.id]; i.qty += +el.dataset.d; if (i.qty < 1) delete state.cart[i.id]; else if (p && i.qty > p.stock) i.qty = p.stock; saveCart(); }
  else if ((el = g('data-rm'))) { delete state.cart[el.dataset.rm]; saveCart(); toast('Item removed'); }
  else if (g('data-checkout')) startCheckout();
  else if (t.id === 'retry') loadProducts();
  else if (t.id === 'reset') setCat('');
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.pcard')) openProduct(+e.target.dataset.open); });
let timer; $('#q').addEventListener('input', e => { clearTimeout(timer); timer = setTimeout(() => { state.q = e.target.value.trim(); state.cat = ''; state.page = 1; $$('.cb').forEach(b => b.classList.toggle('on', b.dataset.cat === '')); loadProducts(); }, 350); });
$('#searchForm').addEventListener('submit', e => { e.preventDefault(); $('#products').scrollIntoView({ behavior: 'smooth' }); });
$('#sort').addEventListener('change', e => { state.sort = e.target.value; state.page = 1; loadProducts(); });
$('#dealBtn').addEventListener('click', () => { state.sort = 'discountPercentage:desc'; $('#sort').value = state.sort; setCat(''); $('#products').scrollIntoView({ behavior: 'smooth' }); });

/* ---------- Scroll reveal and count-up ---------- */
const io = new IntersectionObserver(es => es.forEach(x => {
  if (!x.isIntersecting) return; x.target.classList.add('s');
  $$('[data-n]', x.target).forEach(c => { const n = +c.dataset.n, dec = n % 1 ? 1 : 0; let v = 0; const t = setInterval(() => { v = Math.min(n, v + n / 30); c.textContent = v.toFixed(dec); if (v >= n) clearInterval(t); }, 35); });
  io.unobserve(x.target);
}), { threshold: .15 });
$$('.rv').forEach(e => io.observe(e));

renderCart(); renderWish(); loadCategories(); loadHero(); loadProducts();
