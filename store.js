// Centralized product store — persists admin changes to localStorage
const Store = (() => {
  const KEY = 'brooklyn_roots_products';

  function getProducts() {
    try {
      const saved = localStorage.getItem(KEY);
      return saved ? JSON.parse(saved) : [...PRODUCTS_DEFAULT];
    } catch {
      return [...PRODUCTS_DEFAULT];
    }
  }

  function saveProducts(products) {
    localStorage.setItem(KEY, JSON.stringify(products));
  }

  function getProduct(id) {
    return getProducts().find(p => p.id === id) || null;
  }

  function addProduct(product) {
    const products = getProducts();
    const maxId = products.reduce((m, p) => Math.max(m, p.id), 0);
    const newProduct = { ...product, id: maxId + 1 };
    products.push(newProduct);
    saveProducts(products);
    return newProduct;
  }

  function updateProduct(id, changes) {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx === -1) return null;
    products[idx] = { ...products[idx], ...changes };
    saveProducts(products);
    return products[idx];
  }

  function deleteProduct(id) {
    const products = getProducts().filter(p => p.id !== id);
    saveProducts(products);
  }

  function resetToDefaults() {
    localStorage.removeItem(KEY);
  }

  // Decrement stock when a cart order is placed (future hook)
  function decrementStock(id, qty = 1) {
    const p = getProduct(id);
    if (!p) return;
    updateProduct(id, { stock: Math.max(0, p.stock - qty) });
  }

  function nextId() {
    return getProducts().reduce((m, p) => Math.max(m, p.id), 0) + 1;
  }

  return { getProducts, getProduct, addProduct, updateProduct, deleteProduct, resetToDefaults, decrementStock, nextId };
})();

// Expose PRODUCTS as a live alias so existing code still works
// (shop.js and main.js reference PRODUCTS; we alias it to the live store)
Object.defineProperty(window, 'PRODUCTS', {
  get: () => Store.getProducts(),
  configurable: true,
});
