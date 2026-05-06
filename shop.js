// Shop page: filtering, sorting, rendering
(function () {
  if (!document.getElementById('shopGrid')) return;

  let activeCategory = 'all';
  let activePrice = 'all';
  let activeLights = [];
  let activeCare = [];
  let activeSort = 'default';

  function getFilteredProducts() {
    let list = [...PRODUCTS];

    if (activeCategory !== 'all') {
      list = list.filter(p => p.category === activeCategory);
    }

    if (activePrice !== 'all') {
      if (activePrice === 'under20') list = list.filter(p => p.price < 20);
      else if (activePrice === '20to50') list = list.filter(p => p.price >= 20 && p.price <= 50);
      else if (activePrice === 'over50') list = list.filter(p => p.price > 50);
    }

    if (activeLights.length > 0) {
      list = list.filter(p => activeLights.includes(p.light));
    }

    if (activeCare.length > 0) {
      list = list.filter(p => activeCare.includes(p.care));
    }

    switch (activeSort) {
      case 'price-asc':  list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'name-asc':   list.sort((a, b) => a.name.localeCompare(b.name)); break;
    }

    return list;
  }

  function renderShop() {
    const grid = document.getElementById('shopGrid');
    const empty = document.getElementById('emptyState');
    const count = document.getElementById('resultsCount');
    const products = getFilteredProducts();

    if (products.length === 0) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      count.textContent = 'No plants found';
      return;
    }

    empty.style.display = 'none';
    const label = products.length === PRODUCTS.length
      ? `Showing all ${products.length} plants`
      : `Showing ${products.length} plant${products.length !== 1 ? 's' : ''}`;
    count.textContent = label;

    grid.innerHTML = products.map(p => buildCard(p)).join('');

    grid.querySelectorAll('.product-card__add').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.id);
        Cart.addItem(id);
        showToast(`🌿 ${PRODUCTS.find(p => p.id === id).name} added to cart!`);
      });
    });
  }

  function buildCard(p) {
    const badgeHtml = p.badge
      ? `<span class="product-card__badge">${p.badge}</span>`
      : '';
    const outOfStock = p.stock === 0;
    const lowStock = p.stock > 0 && p.stock <= 5;
    const stockHtml = outOfStock
      ? `<span class="product-card__stock product-card__stock--out">Out of Stock</span>`
      : lowStock
        ? `<span class="product-card__stock product-card__stock--low">Only ${p.stock} left</span>`
        : '';
    const addBtn = outOfStock
      ? `<button class="product-card__add product-card__add--disabled" disabled aria-label="Out of stock">✕</button>`
      : `<button class="product-card__add" data-id="${p.id}" aria-label="Add to cart">+</button>`;
    return `
      <div class="product-card${outOfStock ? ' product-card--out' : ''}">
        <div class="product-card__image">
          ${badgeHtml}
          ${p.emoji}
        </div>
        <div class="product-card__body">
          <p class="product-card__category">${formatCategory(p.category)}</p>
          <h3 class="product-card__name">${p.name}</h3>
          <p class="product-card__desc">${p.description}</p>
          <div class="product-card__meta">
            <span class="product-card__tag">💡 ${formatLight(p.light)}</span>
            <span class="product-card__tag">🌿 ${formatCare(p.care)}</span>
          </div>
          <div class="product-card__footer">
            <div>
              <span class="product-card__price">$${p.price.toFixed(2)}</span>
              ${stockHtml}
            </div>
            ${addBtn}
          </div>
        </div>
      </div>`;
  }

  function formatCategory(c) {
    const map = { indoor: 'Indoor', outdoor: 'Outdoor', succulents: 'Succulents & Cacti', tropical: 'Tropical', herbs: 'Herbs & Edibles' };
    return map[c] || c;
  }
  function formatLight(l) {
    const map = { low: 'Low light', medium: 'Medium light', bright: 'Bright indirect', 'full-sun': 'Full sun' };
    return map[l] || l;
  }
  function formatCare(c) {
    const map = { easy: 'Easy care', moderate: 'Moderate', expert: 'Expert' };
    return map[c] || c;
  }

  // Read URL param for initial category
  const params = new URLSearchParams(window.location.search);
  const urlCat = params.get('category');
  if (urlCat) {
    activeCategory = urlCat;
    const radio = document.querySelector(`input[name="category"][value="${urlCat}"]`);
    if (radio) radio.checked = true;
  }

  // Category filter
  document.querySelectorAll('input[name="category"]').forEach(r => {
    r.addEventListener('change', () => {
      activeCategory = r.value;
      renderShop();
    });
  });

  // Price filter
  document.querySelectorAll('input[name="price"]').forEach(r => {
    r.addEventListener('change', () => {
      activePrice = r.value;
      renderShop();
    });
  });

  // Light checkboxes
  document.querySelectorAll('input[name="light"]').forEach(cb => {
    cb.addEventListener('change', () => {
      activeLights = Array.from(document.querySelectorAll('input[name="light"]:checked')).map(c => c.value);
      renderShop();
    });
  });

  // Care checkboxes
  document.querySelectorAll('input[name="care"]').forEach(cb => {
    cb.addEventListener('change', () => {
      activeCare = Array.from(document.querySelectorAll('input[name="care"]:checked')).map(c => c.value);
      renderShop();
    });
  });

  // Sort
  document.getElementById('sortSelect').addEventListener('change', e => {
    activeSort = e.target.value;
    renderShop();
  });

  // Clear filters
  function clearFilters() {
    activeCategory = 'all';
    activePrice = 'all';
    activeLights = [];
    activeCare = [];
    document.querySelector('input[name="category"][value="all"]').checked = true;
    document.querySelector('input[name="price"][value="all"]').checked = true;
    document.querySelectorAll('input[name="light"], input[name="care"]').forEach(cb => cb.checked = false);
    renderShop();
  }
  document.getElementById('clearFilters').addEventListener('click', clearFilters);
  const cf2 = document.getElementById('clearFilters2');
  if (cf2) cf2.addEventListener('click', clearFilters);

  renderShop();
})();
