// Cart page logic
(function () {
  if (!document.getElementById('cartItems')) return;

  const DELIVERY_FREE_THRESHOLD = 50;
  const DELIVERY_STANDARD = 7.99;
  const DELIVERY_SAMEDAY  = 12.00;
  const TAX_RATE = 0.08875;
  const PROMO_CODES = { BKLYN10: 0.10, PLANTS20: 0.20, WELCOME: 0.15 };

  let promoDiscount = 0;
  let promoCode = null;

  // ── Render cart items ────────────────────────────────────────────────
  function render() {
    const items = Cart.getItems();
    const cartEmpty    = document.getElementById('cartEmpty');
    const cartItemsCol = document.getElementById('cartItemsCol');
    const cartSummaryEl = document.getElementById('cartSummary');

    if (items.length === 0) {
      cartEmpty.style.display    = 'block';
      cartItemsCol.style.display = 'none';
      cartSummaryEl.style.display = 'none';
      return;
    }

    cartEmpty.style.display    = 'none';
    cartItemsCol.style.display = 'block';
    cartSummaryEl.style.display = 'block';

    const container = document.getElementById('cartItems');
    container.innerHTML = items.map(item => {
      const p = PRODUCTS.find(pr => pr.id === item.id);
      if (!p) return '';
      const lineTotal = (p.price * item.qty).toFixed(2);
      return `
        <div class="cart-item" data-id="${p.id}">
          <div class="cart-item__product">
            <div class="cart-item__emoji">${p.emoji}</div>
            <div class="cart-item__info">
              <p class="cart-item__name">${p.name}</p>
              <p class="cart-item__size">${formatCategory(p.category)}</p>
            </div>
          </div>
          <div class="cart-item__price">$${p.price.toFixed(2)}</div>
          <div class="cart-item__qty">
            <button class="qty-btn" data-action="dec" data-id="${p.id}">−</button>
            <span class="qty-num">${item.qty}</span>
            <button class="qty-btn" data-action="inc" data-id="${p.id}">+</button>
          </div>
          <div class="cart-item__total">$${lineTotal}</div>
          <button class="cart-item__remove" data-id="${p.id}" aria-label="Remove">✕</button>
        </div>`;
    }).join('');

    container.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id);
        const cur = Cart.getItems().find(i => i.id === id);
        if (!cur) return;
        Cart.updateQty(id, cur.qty + (btn.dataset.action === 'inc' ? 1 : -1));
        render();
      });
    });

    container.querySelectorAll('.cart-item__remove').forEach(btn => {
      btn.addEventListener('click', () => { Cart.removeItem(parseInt(btn.dataset.id)); render(); });
    });

    updateSummary();
  }

  // ── Summary ──────────────────────────────────────────────────────────
  function calcTotals() {
    const sub = Cart.subtotal();
    const discounted = sub * (1 - promoDiscount);
    const delivMethod = document.querySelector('input[name="delivery"]:checked');
    const isSameday = delivMethod && delivMethod.value === 'sameday';
    const delivery = isSameday ? DELIVERY_SAMEDAY : (discounted >= DELIVERY_FREE_THRESHOLD ? 0 : DELIVERY_STANDARD);
    const tax = discounted * TAX_RATE;
    return { sub, discounted, delivery, tax, total: discounted + delivery + tax };
  }

  function updateSummary() {
    const { discounted, delivery, tax, total } = calcTotals();

    document.getElementById('summarySubtotal').textContent = `$${discounted.toFixed(2)}`;
    document.getElementById('summaryDelivery').textContent = delivery === 0 ? 'FREE' : `$${delivery.toFixed(2)}`;
    document.getElementById('summaryTax').textContent      = `$${tax.toFixed(2)}`;
    document.getElementById('summaryTotal').textContent    = `$${total.toFixed(2)}`;
    document.getElementById('finalTotal').textContent      = `$${total.toFixed(2)}`;

    const noteEl = document.getElementById('deliveryNote');
    if (delivery > 0 && delivery === DELIVERY_STANDARD) {
      const needed = (DELIVERY_FREE_THRESHOLD - discounted).toFixed(2);
      noteEl.style.display = 'flex';
      noteEl.querySelector('span').textContent = `Add $${needed} more for free delivery!`;
    } else {
      noteEl.style.display = 'none';
    }

    const labelEl = document.getElementById('deliveryPriceLabel');
    if (labelEl) labelEl.textContent = delivery === 0 ? 'FREE' : `$${DELIVERY_STANDARD.toFixed(2)}`;
  }

  document.querySelectorAll('input[name="delivery"]').forEach(r =>
    r.addEventListener('change', updateSummary));

  // ── Promo ────────────────────────────────────────────────────────────
  document.getElementById('promoApply').addEventListener('click', () => {
    const code  = document.getElementById('promoInput').value.trim().toUpperCase();
    const msgEl = document.getElementById('promoMsg');
    if (PROMO_CODES[code]) {
      promoDiscount = PROMO_CODES[code];
      promoCode = code;
      msgEl.style.color = 'var(--green-mid)';
      msgEl.textContent = `✓ Code applied — ${Math.round(promoDiscount * 100)}% off!`;
      updateSummary();
    } else {
      msgEl.style.color = '#e63946';
      msgEl.textContent = 'Invalid promo code.';
    }
  });

  // ── Checkout modal open/close ────────────────────────────────────────
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    updateSummary();
    document.getElementById('checkoutModal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
  });

  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('checkoutModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });

  function closeModal() {
    document.getElementById('checkoutModal').style.display = 'none';
    document.body.style.overflow = '';
  }

  // ── Card type detection ──────────────────────────────────────────────
  function detectCardType(num) {
    const n = num.replace(/\s/g, '');
    if (/^4/.test(n))           return { name: 'Visa',       symbol: 'VISA' };
    if (/^5[1-5]/.test(n))      return { name: 'Mastercard', symbol: 'MC'   };
    if (/^2[2-7]/.test(n))      return { name: 'Mastercard', symbol: 'MC'   };
    if (/^3[47]/.test(n))       return { name: 'Amex',       symbol: 'AMEX' };
    if (/^6(?:011|5)/.test(n))  return { name: 'Discover',   symbol: 'DISC' };
    return null;
  }

  const cardInput   = document.getElementById('cardNumber');
  const expiryInput = document.getElementById('cardExpiry');
  const cvcInput    = document.getElementById('cardCvc');
  const cardTypeBadge = document.getElementById('cardTypeBadge');

  if (cardInput) {
    cardInput.addEventListener('input', e => {
      let val = e.target.value.replace(/\D/g, '').slice(0, 16);
      val = val.replace(/(.{4})/g, '$1 ').trim();
      e.target.value = val;
      const type = detectCardType(val);
      if (cardTypeBadge) {
        cardTypeBadge.textContent = type ? type.symbol : '';
        cardTypeBadge.style.opacity = type ? '1' : '0';
      }
    });
  }

  if (expiryInput) {
    expiryInput.addEventListener('input', e => {
      let val = e.target.value.replace(/\D/g, '').slice(0, 4);
      if (val.length >= 3) val = val.slice(0, 2) + ' / ' + val.slice(2);
      e.target.value = val;
    });
  }

  // ── Validation ───────────────────────────────────────────────────────
  function validateExpiry(val) {
    const match = val.replace(/\s/g, '').match(/^(\d{2})\/(\d{2})$/);
    if (!match) return false;
    const month = parseInt(match[1], 10);
    const year  = parseInt('20' + match[2], 10);
    if (month < 1 || month > 12) return false;
    const now = new Date();
    return new Date(year, month - 1, 1) >= new Date(now.getFullYear(), now.getMonth(), 1);
  }

  function showFieldError(input, msg) {
    input.style.borderColor = '#e63946';
    let err = input.nextElementSibling;
    if (!err || !err.classList.contains('field-error')) {
      err = document.createElement('p');
      err.className = 'field-error';
      input.parentNode.insertBefore(err, input.nextSibling);
    }
    err.textContent = msg;
  }

  function clearFieldError(input) {
    input.style.borderColor = '';
    const err = input.nextElementSibling;
    if (err && err.classList.contains('field-error')) err.remove();
  }

  // ── Checkout submit ──────────────────────────────────────────────────
  document.getElementById('checkoutForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);

    // Validate card
    const rawCard   = (fd.get('cardNumber') || '').replace(/\s/g, '');
    const rawExpiry = (fd.get('cardExpiry') || '').trim();
    const rawCvc    = (fd.get('cardCvc') || '').trim();
    let valid = true;

    if (rawCard.length < 15) {
      showFieldError(cardInput, 'Enter a valid card number.');
      valid = false;
    } else { clearFieldError(cardInput); }

    if (!validateExpiry(rawExpiry)) {
      showFieldError(expiryInput, 'Enter a valid expiry date (MM / YY).');
      valid = false;
    } else { clearFieldError(expiryInput); }

    if (rawCvc.length < 3) {
      showFieldError(cvcInput, 'Enter a valid CVC.');
      valid = false;
    } else { clearFieldError(cvcInput); }

    if (!valid) return;

    // Show processing overlay
    const overlay = document.getElementById('paymentProcessing');
    overlay.style.display = 'flex';

    setTimeout(() => {
      overlay.style.display = 'none';
      buildAndSaveOrder(fd, rawCard, rawExpiry);
    }, 2000);
  });

  function buildAndSaveOrder(fd, rawCard, rawExpiry) {
    const { discounted, delivery, tax, total } = calcTotals();
    const cartItems = Cart.getItems();
    const cardType  = detectCardType(rawCard);
    const isSameday = (fd.get('delivery') === 'sameday');

    const order = {
      id:         Orders.newOrderId(),
      createdAt:  new Date().toISOString(),
      updatedAt:  new Date().toISOString(),
      status:     'pending',
      statusHistory: [{ status: 'pending', timestamp: new Date().toISOString() }],
      customer: {
        firstName: fd.get('firstName') || '',
        lastName:  fd.get('lastName')  || '',
        email:     fd.get('email')     || '',
        phone:     fd.get('phone')     || '',
      },
      address: {
        street: fd.get('street') || '',
        city:   fd.get('city')   || 'Brooklyn',
        state:  fd.get('state')  || 'NY',
        zip:    fd.get('zip')    || '',
      },
      deliveryMethod: isSameday ? 'sameday' : 'standard',
      items: cartItems.map(ci => {
        const p = PRODUCTS.find(pr => pr.id === ci.id);
        return { id: ci.id, name: p.name, emoji: p.emoji, category: p.category, qty: ci.qty, price: p.price, lineTotal: p.price * ci.qty };
      }),
      subtotal:  Cart.subtotal(),
      discount:  Cart.subtotal() * promoDiscount,
      promoCode: promoCode,
      delivery,
      tax,
      total,
      payment: {
        type: cardType ? cardType.name : 'Card',
        last4: rawCard.slice(-4),
      },
      trackingNumber: null,
      notes: '',
    };

    Orders.save(order);
    Cart.clear();

    document.getElementById('checkoutModal').style.display = 'none';
    document.getElementById('confirmOrderId').textContent  = order.id;
    document.getElementById('confirmOrderTotal').textContent = `$${total.toFixed(2)}`;
    document.getElementById('confirmModal').style.display  = 'flex';
    document.body.style.overflow = '';
  }

  document.getElementById('confirmModal').addEventListener('click', e => {
    if (e.target === e.currentTarget) {
      e.currentTarget.style.display = 'none';
    }
  });

  function formatCategory(c) {
    const map = { indoor: 'Indoor Plant', outdoor: 'Outdoor Plant', succulents: 'Succulent', tropical: 'Tropical', herbs: 'Herb' };
    return map[c] || c;
  }

  render();
})();
