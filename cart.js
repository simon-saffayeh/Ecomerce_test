// Shared cart module — works on all pages
const Cart = (() => {
  const STORAGE_KEY = 'brooklyn_roots_cart';

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  }

  function save(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    updateBadge();
  }

  function getItems() { return load(); }

  function addItem(productId, qty = 1) {
    const items = load();
    const existing = items.find(i => i.id === productId);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({ id: productId, qty });
    }
    save(items);
  }

  function removeItem(productId) {
    const items = load().filter(i => i.id !== productId);
    save(items);
  }

  function updateQty(productId, qty) {
    if (qty <= 0) { removeItem(productId); return; }
    const items = load();
    const item = items.find(i => i.id === productId);
    if (item) item.qty = qty;
    save(items);
  }

  function clear() {
    localStorage.removeItem(STORAGE_KEY);
    updateBadge();
  }

  function totalItems() {
    return load().reduce((sum, i) => sum + i.qty, 0);
  }

  function subtotal() {
    return load().reduce((sum, i) => {
      const p = PRODUCTS.find(p => p.id === i.id);
      return sum + (p ? p.price * i.qty : 0);
    }, 0);
  }

  function updateBadge() {
    document.querySelectorAll('#cartCount').forEach(el => {
      const n = totalItems();
      el.textContent = n;
      el.style.display = n > 0 ? 'flex' : 'none';
    });
  }

  // Init badge on page load
  document.addEventListener('DOMContentLoaded', updateBadge);

  return { getItems, addItem, removeItem, updateQty, clear, totalItems, subtotal };
})();
