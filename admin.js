// Admin dashboard logic
(function () {
  const ADMIN_PASSWORD = 'brooklyn2026';
  const AUTH_KEY = 'brooklyn_roots_admin_auth';

  // ── Auth ──────────────────────────────────────────────────────────────
  function isAuthed() { return sessionStorage.getItem(AUTH_KEY) === '1'; }

  function showDashboard() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminShell').style.display = 'flex';
    refreshStats();
    renderInventoryTable();
    updateLowStockBadge();
    updateNewOrdersBadge();
  }

  if (isAuthed()) {
    showDashboard();
  }

  document.getElementById('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const pwd = document.getElementById('loginPassword').value;
    if (pwd === ADMIN_PASSWORD) {
      sessionStorage.setItem(AUTH_KEY, '1');
      showDashboard();
    } else {
      document.getElementById('loginError').textContent = 'Incorrect password. Try again.';
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem(AUTH_KEY);
    location.reload();
  });

  // ── Navigation ────────────────────────────────────────────────────────
  const views = { inventory: 'viewInventory', add: 'viewAdd', orders: 'viewOrders', lowstock: 'viewLowstock' };
  const titles = {
    inventory: ['Inventory', 'Manage your products, prices, and stock levels.'],
    add:       ['Add Product', 'Create a new product for the store.'],
    orders:    ['Orders', 'View, fulfill, and ship customer orders.'],
    lowstock:  ['Low Stock Alerts', 'Products that need restocking soon.'],
  };

  function switchView(key) {
    Object.values(views).forEach(id => document.getElementById(id).style.display = 'none');
    document.getElementById(views[key]).style.display = 'block';
    document.querySelectorAll('.sidebar-link[data-view]').forEach(l => l.classList.remove('active'));
    document.querySelector(`.sidebar-link[data-view="${key}"]`).classList.add('active');
    document.getElementById('viewTitle').textContent = titles[key][0];
    document.getElementById('viewSubtitle').textContent = titles[key][1];

    const statsRow = document.getElementById('statsRow');
    statsRow.style.display = key === 'inventory' ? 'grid' : 'none';

    if (key === 'lowstock')  renderLowStockTable();
    if (key === 'inventory') renderInventoryTable();
    if (key === 'orders')    renderOrdersView();
  }

  document.querySelectorAll('.sidebar-link[data-view]').forEach(link => {
    link.addEventListener('click', e => { e.preventDefault(); switchView(link.dataset.view); });
  });

  document.getElementById('topAddBtn').addEventListener('click', () => switchView('add'));
  document.getElementById('cancelAdd').addEventListener('click', () => switchView('inventory'));

  // ── Stats ─────────────────────────────────────────────────────────────
  function refreshStats() {
    const products = Store.getProducts();
    const inStock = products.filter(p => p.stock > 5).length;
    const low = products.filter(p => p.stock > 0 && p.stock <= 5).length;
    const out = products.filter(p => p.stock === 0).length;
    const value = products.reduce((s, p) => s + p.price * p.stock, 0);

    document.getElementById('statTotal').textContent = products.length;
    document.getElementById('statInStock').textContent = inStock;
    document.getElementById('statLow').textContent = low;
    document.getElementById('statOut').textContent = out;
    document.getElementById('statValue').textContent = '$' + value.toFixed(2);
  }

  function updateLowStockBadge() {
    const n = Store.getProducts().filter(p => p.stock <= 5).length;
    const badge = document.getElementById('lowStockBadge');
    badge.textContent = n;
    badge.style.display = n > 0 ? 'inline' : 'none';
  }

  // ── Sorting ───────────────────────────────────────────────────────────
  let sortCol = null;
  let sortDir = 'asc';

  function stockOrder(p) {
    if (p.stock === 0) return 2;
    if (p.stock <= 5) return 1;
    return 0;
  }

  function applySort(products) {
    if (!sortCol) return products;
    return [...products].sort((a, b) => {
      let av, bv;
      switch (sortCol) {
        case 'name':     av = a.name.toLowerCase();     bv = b.name.toLowerCase();     break;
        case 'category': av = a.category.toLowerCase(); bv = b.category.toLowerCase(); break;
        case 'price':    av = a.price;                  bv = b.price;                  break;
        case 'stock':    av = a.stock;                  bv = b.stock;                  break;
        case 'status':   av = stockOrder(a);            bv = stockOrder(b);            break;
        default: return 0;
      }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });
  }

  function updateSortHeaders() {
    document.querySelectorAll('#productTable th.sortable').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (th.dataset.col === sortCol) {
        th.classList.add(sortDir === 'asc' ? 'sort-asc' : 'sort-desc');
      }
    });
  }

  document.querySelectorAll('#productTable th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      if (sortCol === th.dataset.col) {
        sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        sortCol = th.dataset.col;
        sortDir = 'asc';
      }
      updateSortHeaders();
      renderInventoryTable();
    });
  });

  // ── Filtering ─────────────────────────────────────────────────────────
  let searchQ = '';
  let filterCat = 'all';
  let filterStock = 'all';

  document.getElementById('searchInput').addEventListener('input', e => {
    searchQ = e.target.value.toLowerCase();
    renderInventoryTable();
  });
  document.getElementById('filterCategory').addEventListener('change', e => {
    filterCat = e.target.value;
    renderInventoryTable();
  });
  document.getElementById('filterStock').addEventListener('change', e => {
    filterStock = e.target.value;
    renderInventoryTable();
  });

  function applyFilters(products) {
    return products.filter(p => {
      if (searchQ && !p.name.toLowerCase().includes(searchQ) && !p.description.toLowerCase().includes(searchQ)) return false;
      if (filterCat !== 'all' && p.category !== filterCat) return false;
      if (filterStock === 'instock' && p.stock <= 5) return false;
      if (filterStock === 'low' && !(p.stock > 0 && p.stock <= 5)) return false;
      if (filterStock === 'out' && p.stock !== 0) return false;
      return true;
    });
  }

  // ── Render Table ──────────────────────────────────────────────────────
  function renderInventoryTable() {
    const tbody = document.getElementById('productTableBody');
    const products = applySort(applyFilters(Store.getProducts()));
    tbody.innerHTML = products.map(p => buildRow(p)).join('');
    attachRowEvents(tbody);
  }

  function renderLowStockTable() {
    const tbody = document.getElementById('lowStockTableBody');
    const products = Store.getProducts().filter(p => p.stock <= 5);
    const empty = document.getElementById('lowStockEmpty');

    if (products.length === 0) {
      tbody.innerHTML = '';
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';
    tbody.innerHTML = products.map(p => buildRow(p, true)).join('');
    attachRowEvents(tbody);
  }

  function buildRow(p, compact = false) {
    const badge = stockBadge(p.stock);
    const catLabel = formatCategory(p.category);
    const featClass = p.featured ? 'on' : '';
    const actionsCols = compact ? '' : `<td><button class="featured-toggle ${featClass}" data-id="${p.id}" title="Toggle featured"></button></td>`;
    return `
      <tr data-id="${p.id}">
        <td>
          <div class="cell-product">
            <div class="cell-emoji">${p.emoji}</div>
            <div>
              <div class="cell-name">${p.name}</div>
              <div class="cell-desc">${p.description}</div>
            </div>
          </div>
        </td>
        <td><span class="cat-pill">${catLabel}</span></td>
        <td class="cell-price">$${p.price.toFixed(2)}</td>
        <td class="cell-stock">${p.stock}</td>
        <td>${badge}</td>
        ${actionsCols}
        <td>
          <div class="cell-actions">
            <button class="btn btn-ghost btn-sm action-stock" data-id="${p.id}" title="Update stock">📦 Stock</button>
            <button class="btn btn-ghost btn-sm action-edit" data-id="${p.id}" title="Edit product">✏️ Edit</button>
            <button class="btn btn-ghost btn-sm action-delete" data-id="${p.id}" title="Delete product">🗑️</button>
          </div>
        </td>
      </tr>`;
  }

  function attachRowEvents(tbody) {
    tbody.querySelectorAll('.action-edit').forEach(btn => {
      btn.addEventListener('click', () => openEditModal(parseInt(btn.dataset.id)));
    });
    tbody.querySelectorAll('.action-delete').forEach(btn => {
      btn.addEventListener('click', () => openDeleteModal(parseInt(btn.dataset.id)));
    });
    tbody.querySelectorAll('.action-stock').forEach(btn => {
      btn.addEventListener('click', () => openStockModal(parseInt(btn.dataset.id)));
    });
    tbody.querySelectorAll('.featured-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id);
        const p = Store.getProduct(id);
        Store.updateProduct(id, { featured: !p.featured });
        btn.classList.toggle('on');
        toast(p.featured ? '🌿 Removed from homepage.' : '🌟 Added to homepage!');
        refreshStats();
      });
    });
  }

  function stockBadge(stock) {
    if (stock === 0) return `<span class="stock-badge stock-badge--out">● Out of Stock</span>`;
    if (stock <= 5) return `<span class="stock-badge stock-badge--low">⚠ Low (${stock})</span>`;
    return `<span class="stock-badge stock-badge--in">✓ In Stock</span>`;
  }

  function formatCategory(c) {
    const map = { indoor: 'Indoor', outdoor: 'Outdoor', succulents: 'Succulents', tropical: 'Tropical', herbs: 'Herbs' };
    return map[c] || c;
  }

  // ── Add Product ───────────────────────────────────────────────────────
  document.getElementById('addProductForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const product = {
      name: fd.get('name').trim(),
      emoji: fd.get('emoji').trim() || '🌿',
      category: fd.get('category'),
      price: parseFloat(fd.get('price')),
      stock: parseInt(fd.get('stock'), 10),
      light: fd.get('light'),
      care: fd.get('care'),
      badge: fd.get('badge').trim() || null,
      description: fd.get('description').trim(),
      featured: fd.get('featured') === 'on',
    };
    Store.addProduct(product);
    e.target.reset();
    toast(`✅ "${product.name}" added to inventory!`);
    refreshStats();
    updateLowStockBadge();
    switchView('inventory');
  });

  // ── Edit Modal ────────────────────────────────────────────────────────
  function openEditModal(id) {
    const p = Store.getProduct(id);
    if (!p) return;
    const form = document.getElementById('editProductForm');
    form.querySelector('[name="id"]').value = p.id;
    form.querySelector('[name="name"]').value = p.name;
    form.querySelector('[name="emoji"]').value = p.emoji;
    form.querySelector('[name="category"]').value = p.category;
    form.querySelector('[name="price"]').value = p.price;
    form.querySelector('[name="stock"]').value = p.stock;
    form.querySelector('[name="light"]').value = p.light;
    form.querySelector('[name="care"]').value = p.care;
    form.querySelector('[name="badge"]').value = p.badge || '';
    form.querySelector('[name="description"]').value = p.description;
    form.querySelector('[name="featured"]').checked = !!p.featured;
    document.getElementById('editModal').style.display = 'flex';
  }

  document.getElementById('editProductForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const id = parseInt(fd.get('id'));
    const changes = {
      name: fd.get('name').trim(),
      emoji: fd.get('emoji').trim() || '🌿',
      category: fd.get('category'),
      price: parseFloat(fd.get('price')),
      stock: parseInt(fd.get('stock'), 10),
      light: fd.get('light'),
      care: fd.get('care'),
      badge: fd.get('badge').trim() || null,
      description: fd.get('description').trim(),
      featured: fd.get('featured') === 'on',
    };
    Store.updateProduct(id, changes);
    closeEditModal();
    renderInventoryTable();
    refreshStats();
    updateLowStockBadge();
    toast(`✅ "${changes.name}" updated.`);
  });

  function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
  }
  document.getElementById('editModalClose').addEventListener('click', closeEditModal);
  document.getElementById('editCancelBtn').addEventListener('click', closeEditModal);
  document.getElementById('editModal').addEventListener('click', e => { if (e.target === e.currentTarget) closeEditModal(); });

  // ── Delete Modal ──────────────────────────────────────────────────────
  let pendingDeleteId = null;

  function openDeleteModal(id) {
    pendingDeleteId = id;
    const p = Store.getProduct(id);
    document.getElementById('deleteProductName').textContent = `${p.emoji} ${p.name}`;
    document.getElementById('deleteModal').style.display = 'flex';
  }

  document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
    if (pendingDeleteId === null) return;
    const p = Store.getProduct(pendingDeleteId);
    Store.deleteProduct(pendingDeleteId);
    pendingDeleteId = null;
    document.getElementById('deleteModal').style.display = 'none';
    renderInventoryTable();
    if (document.getElementById('viewLowstock').style.display !== 'none') renderLowStockTable();
    refreshStats();
    updateLowStockBadge();
    toast(`🗑️ "${p.name}" deleted.`);
  });

  document.getElementById('cancelDeleteBtn').addEventListener('click', () => {
    pendingDeleteId = null;
    document.getElementById('deleteModal').style.display = 'none';
  });

  // ── Stock Modal ───────────────────────────────────────────────────────
  let stockEditId = null;

  function openStockModal(id) {
    stockEditId = id;
    const p = Store.getProduct(id);
    document.getElementById('stockProductName').textContent = `${p.emoji} ${p.name}`;
    document.getElementById('stockQtyInput').value = p.stock;
    document.getElementById('stockModal').style.display = 'flex';
  }

  document.getElementById('stockDecBtn').addEventListener('click', () => {
    const input = document.getElementById('stockQtyInput');
    input.value = Math.max(0, parseInt(input.value || 0) - 1);
  });
  document.getElementById('stockIncBtn').addEventListener('click', () => {
    const input = document.getElementById('stockQtyInput');
    input.value = parseInt(input.value || 0) + 1;
  });

  document.getElementById('stockSaveBtn').addEventListener('click', () => {
    if (stockEditId === null) return;
    const qty = parseInt(document.getElementById('stockQtyInput').value, 10);
    if (isNaN(qty) || qty < 0) return;
    Store.updateProduct(stockEditId, { stock: qty });
    document.getElementById('stockModal').style.display = 'none';
    renderInventoryTable();
    if (document.getElementById('viewLowstock').style.display !== 'none') renderLowStockTable();
    refreshStats();
    updateLowStockBadge();
    toast(`📦 Stock updated to ${qty}.`);
    stockEditId = null;
  });

  function closeStockModal() {
    stockEditId = null;
    document.getElementById('stockModal').style.display = 'none';
  }
  document.getElementById('stockModalClose').addEventListener('click', closeStockModal);
  document.getElementById('stockCancelBtn').addEventListener('click', closeStockModal);
  document.getElementById('stockModal').addEventListener('click', e => { if (e.target === e.currentTarget) closeStockModal(); });

  // ── Toast ─────────────────────────────────────────────────────────────
  function toast(msg, duration = 2800) {
    const el = document.getElementById('adminToast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), duration);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ORDERS SECTION
  // ═══════════════════════════════════════════════════════════════════════

  const STATUS_ORDER = ['pending', 'processing', 'packed', 'shipped', 'delivered'];
  const STATUS_LABELS = { pending: 'Pending', processing: 'Processing', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' };
  const STATUS_NEXT   = { pending: 'Mark as Processing', processing: 'Mark as Packed', packed: 'Mark as Shipped', shipped: 'Mark as Delivered', delivered: null };

  let orderSearchQ      = '';
  let orderStatusFilter = 'all';
  let orderSortCol      = 'date';
  let orderSortDir      = 'desc';
  let detailOrderId     = null;

  function updateNewOrdersBadge() {
    const n = Orders.getStats().pending;
    const badge = document.getElementById('newOrdersBadge');
    badge.textContent = n;
    badge.style.display = n > 0 ? 'inline' : 'none';
  }

  // ── Filter + sort orders ──────────────────────────────────────────────
  function getFilteredOrders() {
    let list = Orders.getAll();

    if (orderStatusFilter !== 'all') list = list.filter(o => o.status === orderStatusFilter);

    if (orderSearchQ) {
      const q = orderSearchQ.toLowerCase();
      list = list.filter(o =>
        o.id.toLowerCase().includes(q) ||
        (o.customer.firstName + ' ' + o.customer.lastName).toLowerCase().includes(q) ||
        o.customer.email.toLowerCase().includes(q)
      );
    }

    list = [...list].sort((a, b) => {
      let av, bv;
      switch (orderSortCol) {
        case 'id':       av = a.id;                bv = b.id;                break;
        case 'date':     av = a.createdAt;          bv = b.createdAt;         break;
        case 'customer': av = (a.customer.firstName + a.customer.lastName).toLowerCase();
                         bv = (b.customer.firstName + b.customer.lastName).toLowerCase(); break;
        case 'total':    av = a.total;              bv = b.total;             break;
        case 'status':   av = STATUS_ORDER.indexOf(a.status); bv = STATUS_ORDER.indexOf(b.status); break;
        default: return 0;
      }
      if (av < bv) return orderSortDir === 'asc' ? -1 : 1;
      if (av > bv) return orderSortDir === 'asc' ?  1 : -1;
      return 0;
    });

    return list;
  }

  // ── Render orders table ───────────────────────────────────────────────
  function renderOrdersView() {
    const tbody = document.getElementById('ordersTableBody');
    const empty = document.getElementById('ordersEmpty');
    const orders = getFilteredOrders();

    updateNewOrdersBadge();
    updateOrderSortHeaders();

    if (orders.length === 0) {
      tbody.innerHTML = '';
      empty.style.display = 'block';
      return;
    }
    empty.style.display = 'none';

    tbody.innerHTML = orders.map(o => {
      const name     = o.customer.firstName + ' ' + o.customer.lastName;
      const date     = new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const time     = new Date(o.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const itemCount = o.items.reduce((s, i) => s + i.qty, 0);
      const preview  = o.items.slice(0, 2).map(i => i.emoji).join(' ');
      return `
        <tr data-orderid="${o.id}">
          <td><strong class="order-id-link">${o.id}</strong></td>
          <td><div>${date}</div><div class="cell-sub">${time}</div></td>
          <td>
            <div class="cell-name">${name || '—'}</div>
            <div class="cell-sub">${o.customer.email}</div>
          </td>
          <td><span title="${o.items.map(i=>i.name).join(', ')}">${preview} ×${itemCount}</span></td>
          <td><strong>$${o.total.toFixed(2)}</strong></td>
          <td>${orderStatusBadge(o.status)}</td>
          <td>
            <div class="cell-actions">
              <button class="btn btn-ghost btn-sm order-view-btn" data-orderid="${o.id}">🔍 View</button>
            </div>
          </td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('.order-view-btn, .order-id-link').forEach(el => {
      el.addEventListener('click', () => openOrderDetail(el.closest('tr').dataset.orderid));
    });
  }

  function orderStatusBadge(status) {
    const cls = { pending: 'badge--pending', processing: 'badge--processing', packed: 'badge--packed', shipped: 'badge--shipped', delivered: 'badge--delivered' };
    return `<span class="order-status-badge ${cls[status] || ''}">${STATUS_LABELS[status] || status}</span>`;
  }

  // ── Order sort headers ────────────────────────────────────────────────
  function updateOrderSortHeaders() {
    document.querySelectorAll('#ordersTable th.sortable').forEach(th => {
      th.classList.remove('sort-asc', 'sort-desc');
      if (th.dataset.ordercol === orderSortCol) {
        th.classList.add(orderSortDir === 'asc' ? 'sort-asc' : 'sort-desc');
      }
    });
  }

  document.querySelectorAll('#ordersTable th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      if (orderSortCol === th.dataset.ordercol) {
        orderSortDir = orderSortDir === 'asc' ? 'desc' : 'asc';
      } else {
        orderSortCol = th.dataset.ordercol;
        orderSortDir = th.dataset.ordercol === 'date' ? 'desc' : 'asc';
      }
      renderOrdersView();
    });
  });

  // ── Filter controls ───────────────────────────────────────────────────
  document.getElementById('orderSearchInput').addEventListener('input', e => {
    orderSearchQ = e.target.value.toLowerCase();
    renderOrdersView();
  });
  document.getElementById('orderStatusFilter').addEventListener('change', e => {
    orderStatusFilter = e.target.value;
    renderOrdersView();
  });

  // ── Order Detail Modal ────────────────────────────────────────────────
  function openOrderDetail(id) {
    const o = Orders.get(id);
    if (!o) return;
    detailOrderId = id;

    document.getElementById('detailOrderId').textContent    = o.id;
    document.getElementById('detailOrderDate').textContent  =
      new Date(o.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    document.getElementById('detailStatusBadge').outerHTML; // replaced below
    const badge = document.getElementById('detailStatusBadge');
    badge.textContent  = STATUS_LABELS[o.status];
    badge.className    = `order-status-badge ${statusBadgeClass(o.status)}`;

    // Pipeline
    const steps = document.querySelectorAll('#statusPipeline .pipeline-step');
    const currentIdx = STATUS_ORDER.indexOf(o.status);
    steps.forEach((step, i) => {
      step.classList.toggle('done',    i < currentIdx);
      step.classList.toggle('active',  i === currentIdx);
      step.classList.toggle('pending-step', i > currentIdx);
    });

    // Customer
    document.getElementById('detailCustomerName').textContent  = o.customer.firstName + ' ' + o.customer.lastName;
    document.getElementById('detailCustomerEmail').textContent = o.customer.email || '—';
    document.getElementById('detailCustomerPhone').textContent = o.customer.phone || '—';

    // Address
    document.getElementById('detailAddress').textContent =
      `${o.address.street}, ${o.address.city}, ${o.address.state} ${o.address.zip}`;
    document.getElementById('detailDeliveryMethod').textContent =
      o.deliveryMethod === 'sameday' ? '🚀 Same-Day Delivery' : '📦 Standard (2–3 days)';

    // Items
    document.getElementById('detailItems').innerHTML = o.items.map(i => `
      <div class="detail-item">
        <span class="detail-item-emoji">${i.emoji}</span>
        <span class="detail-item-name">${i.name}</span>
        <span class="detail-item-qty">×${i.qty}</span>
        <span class="detail-item-total">$${i.lineTotal.toFixed(2)}</span>
      </div>`).join('');

    // Payment
    document.getElementById('detailPayment').textContent =
      `${o.payment.type} ending in ${o.payment.last4}`;

    // Pricing
    document.getElementById('detailPricing').innerHTML = `
      <div class="pricing-row"><span>Subtotal</span><span>$${o.subtotal.toFixed(2)}</span></div>
      ${o.discount > 0 ? `<div class="pricing-row"><span>Discount (${o.promoCode})</span><span>−$${o.discount.toFixed(2)}</span></div>` : ''}
      <div class="pricing-row"><span>Delivery</span><span>${o.delivery === 0 ? 'FREE' : '$' + o.delivery.toFixed(2)}</span></div>
      <div class="pricing-row"><span>Tax</span><span>$${o.tax.toFixed(2)}</span></div>
      <div class="pricing-row pricing-total"><span>Total</span><span>$${o.total.toFixed(2)}</span></div>`;

    // Tracking
    const trackingInput   = document.getElementById('trackingInput');
    const trackingDisplay = document.getElementById('trackingDisplay');
    trackingInput.value   = o.trackingNumber || '';
    trackingDisplay.textContent = o.trackingNumber ? `Tracking: ${o.trackingNumber}` : '';
    document.getElementById('trackingSection').style.display =
      ['shipped', 'delivered'].includes(o.status) ? 'block' : 'none';

    // Notes
    document.getElementById('orderNotesInput').value = o.notes || '';

    // Advance button
    const nextLabel = STATUS_NEXT[o.status];
    const advBtn    = document.getElementById('advanceStatusBtn');
    advBtn.style.display = nextLabel ? 'inline-flex' : 'none';
    if (nextLabel) advBtn.textContent = nextLabel;

    document.getElementById('orderDetailModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function statusBadgeClass(status) {
    return { pending: 'badge--pending', processing: 'badge--processing', packed: 'badge--packed', shipped: 'badge--shipped', delivered: 'badge--delivered' }[status] || '';
  }

  // Advance status
  document.getElementById('advanceStatusBtn').addEventListener('click', () => {
    const o = Orders.get(detailOrderId);
    if (!o) return;
    const nextIdx = STATUS_ORDER.indexOf(o.status) + 1;
    if (nextIdx >= STATUS_ORDER.length) return;
    const newStatus = STATUS_ORDER[nextIdx];
    const history   = [...(o.statusHistory || []), { status: newStatus, timestamp: new Date().toISOString() }];
    Orders.update(detailOrderId, { status: newStatus, statusHistory: history });
    toast(`✅ Order ${detailOrderId} marked as ${STATUS_LABELS[newStatus]}.`);
    updateNewOrdersBadge();
    renderOrdersView();
    openOrderDetail(detailOrderId); // refresh modal
  });

  // Save tracking number
  document.getElementById('saveTrackingBtn').addEventListener('click', () => {
    const num = document.getElementById('trackingInput').value.trim();
    Orders.update(detailOrderId, { trackingNumber: num || null });
    document.getElementById('trackingDisplay').textContent = num ? `Tracking: ${num}` : '';
    toast('📦 Tracking number saved.');
  });

  // Save notes
  document.getElementById('saveNotesBtn').addEventListener('click', () => {
    const notes = document.getElementById('orderNotesInput').value.trim();
    Orders.update(detailOrderId, { notes });
    toast('📝 Notes saved.');
  });

  function closeOrderDetail() {
    document.getElementById('orderDetailModal').style.display = 'none';
    document.body.style.overflow = '';
    detailOrderId = null;
  }
  document.getElementById('orderDetailClose').addEventListener('click', closeOrderDetail);
  document.getElementById('orderDetailCancelBtn').addEventListener('click', closeOrderDetail);
  document.getElementById('orderDetailModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeOrderDetail();
  });

})();
