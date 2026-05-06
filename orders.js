// Shared order store — persists to localStorage
const Orders = (() => {
  const KEY = 'brooklyn_roots_orders';

  function getAll() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch { return []; }
  }

  function get(id) {
    return getAll().find(o => o.id === id) || null;
  }

  function save(order) {
    const all = getAll();
    all.unshift(order);
    localStorage.setItem(KEY, JSON.stringify(all));
    return order;
  }

  function update(id, changes) {
    const all = getAll();
    const idx = all.findIndex(o => o.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...changes, updatedAt: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(all));
    return all[idx];
  }

  function getStats() {
    const all = getAll();
    return {
      total:      all.length,
      pending:    all.filter(o => o.status === 'pending').length,
      processing: all.filter(o => o.status === 'processing').length,
      packed:     all.filter(o => o.status === 'packed').length,
      shipped:    all.filter(o => o.status === 'shipped').length,
      delivered:  all.filter(o => o.status === 'delivered').length,
    };
  }

  function newOrderId() {
    return 'BKR-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  return { getAll, get, save, update, getStats, newOrderId };
})();
