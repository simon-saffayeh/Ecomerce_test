// Shared utilities: nav, toast, featured grid
(function () {

  // Mobile hamburger
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      mobileNav.classList.toggle('open');
    });
  }

  // Toast notification
  window.showToast = function (msg, duration = 2800) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duration);
  };

  // Newsletter form
  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', e => {
      e.preventDefault();
      showToast('🌿 You\'re subscribed! Welcome to the Brooklyn Roots family.');
      newsletterForm.reset();
    });
  }

  // Featured products grid on homepage
  const featuredGrid = document.getElementById('featuredGrid');
  if (featuredGrid && typeof PRODUCTS !== 'undefined') {
    const featured = PRODUCTS.filter(p => p.featured).slice(0, 6);
    featuredGrid.innerHTML = featured.map(p => {
      const badge = p.badge ? `<span class="product-card__badge">${p.badge}</span>` : '';
      const outOfStock = p.stock === 0;
      const lowStock = p.stock > 0 && p.stock <= 5;
      const stockHtml = outOfStock
        ? `<span class="product-card__stock product-card__stock--out">Out of Stock</span>`
        : lowStock ? `<span class="product-card__stock product-card__stock--low">Only ${p.stock} left</span>` : '';
      const addBtn = outOfStock
        ? `<button class="product-card__add product-card__add--disabled" disabled>✕</button>`
        : `<button class="product-card__add" data-id="${p.id}" aria-label="Add to cart">+</button>`;
      return `
        <div class="product-card${outOfStock ? ' product-card--out' : ''}">
          <div class="product-card__image">
            ${badge}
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
    }).join('');

    featuredGrid.querySelectorAll('.product-card__add').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = parseInt(btn.dataset.id);
        Cart.addItem(id);
        const product = PRODUCTS.find(p => p.id === id);
        showToast(`🌿 ${product.name} added to cart!`);
      });
    });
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

})();
