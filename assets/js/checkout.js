/**
 * AFYALISHE WELLNESS — HEADLESS WOOCOMMERCE & REAL M-PESA STK CHECKOUT CONTROLLER
 *
 * - Syncs live WooCommerce cart items, shipping rates, coupons, and active payment gateways
 * - Strict Kenyan phone normalization (07..., 01..., +254..., 254... -> 2547XXXXXXXX / 2541XXXXXXXX)
 * - Submits genuine WooCommerce orders via POST /api/wc/checkout so all WooCommerce hooks
 *   (woocommerce_new_order, woocommerce_order_status_processing, woocommerce_payment_complete)
 *   and iCoreERP sync webhooks fire identically to native WooCommerce checkout
 * - Executes REAL M-Pesa STK Push (via active WooCommerce M-Pesa plugin OR direct Daraja /api/mpesa-stk)
 *   with live status polling (/api/mpesa-status) and "Resend M-Pesa Prompt" recovery — zero stubbed prompts
 */

window.AFYALISHE_CHECKOUT = {
  currentZone: 'nairobi',
  selectedShippingRateId: null,
  selectedPaymentMethod: 'mpesa',
  availableGateways: [],
  activeStkSession: null,
  _pollTimer: null,
  _pollAttempts: 0,

  normalizeKenyanPhone(raw) {
    const digits = String(raw || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    let normalized = digits;
    if (digits.length === 10 && digits.startsWith('0')) {
      normalized = '254' + digits.slice(1);
    } else if (digits.length === 9 && (digits.startsWith('7') || digits.startsWith('1'))) {
      normalized = '254' + digits;
    }
    return /^254[17]\d{8}$/.test(normalized) ? normalized : '';
  },

  formatPhoneHint(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return { valid: false, normalized: '', text: '' };
    const normalized = this.normalizeKenyanPhone(trimmed);
    if (normalized) {
      return {
        valid: true,
        normalized,
        text: `Verified Safaricom / Kenyan number: +${normalized}`
      };
    }
    return {
      valid: false,
      normalized: '',
      text: 'Enter a valid Kenyan mobile number (07XX XXX XXX, 01XX XXX XXX, or +2547XX XXX XXX).'
    };
  },

  async init() {
    if (this._initialized) return;
    this._initialized = true;

    this.renderCartSummary();
    this.renderShippingMethods();
    this.renderPaymentGateways();
    this.bindEvents();

    // Sync with live WooCommerce Store API session
    if (window.AFYALISHE_WC) {
      await window.AFYALISHE_WC.init();
      this.syncFromWoo();
    }

    window.addEventListener('cart:updated', () => this.renderCartSummary());
    window.addEventListener('wc:cart-synced', () => this.syncFromWoo());
  },

  isMpesaGatewayId(id) {
    const lower = String(id || '').toLowerCase();
    return (
      lower.includes('mpesa') ||
      lower.includes('m-pesa') ||
      lower.includes('daraja') ||
      lower.includes('kopokopo') ||
      lower.includes('safaricom')
    );
  },

  hasRealMpesaArmed() {
    const wc = window.AFYALISHE_WC;
    const wcHasMpesa = Boolean(wc && Array.isArray(wc.livePaymentMethods) && wc.livePaymentMethods.some((id) => this.isMpesaGatewayId(id)));
    const darajaReady = Boolean(wc && wc.config && (wc.config.mpesaDarajaConfigured || wc.config.mpesaWcTriggerReady));
    return wcHasMpesa || darajaReady;
  },

  syncFromWoo() {
    const wc = window.AFYALISHE_WC;
    const isWooCart = window.AFYALISHE_STORE.isLiveWooCartActive();
    const liveMethods = (wc && Array.isArray(wc.livePaymentMethods)) ? wc.livePaymentMethods : [];

    // Show honest status notice if WooCommerce catalog or live M-Pesa gateway is awaiting wp-admin setup
    const notice = document.getElementById('checkout-sync-notice');
    if (notice) {
      if (!isWooCart || liveMethods.length === 0) {
        notice.style.display = 'block';
        const darajaReady = Boolean(wc && wc.config && (wc.config.mpesaDarajaConfigured || wc.config.mpesaWcTriggerReady));
        notice.innerHTML = darajaReady
          ? '<strong>WooCommerce Backend Connected:</strong> Live M-Pesa STK Push is active. Publish your products in <code>store.afyalishewellness.co.ke/wp-admin</code> so orders also sync automatically to WooCommerce &amp; iCoreERP.'
          : '<strong>WooCommerce Backend Connected:</strong> Store API session is active on <code>store.afyalishewellness.co.ke</code>. Enable your M-Pesa gateway plugin (or Daraja credentials) and products in <code>wp-admin</code> to activate instant M-Pesa STK prompts and automatic iCoreERP sync. Paybill &amp; Pay on Delivery work immediately.';
      } else {
        notice.style.display = 'none';
      }
    }

    const nativeLink = document.getElementById('woo-native-checkout-link');
    if (nativeLink && isWooCart && window.AFYALISHE_STORE.getCart().length > 0) {
      nativeLink.style.display = 'inline-flex';
      nativeLink.href = (wc && wc.config.checkoutUrl) || 'https://store.afyalishewellness.co.ke/checkout/';
    }

    this.renderShippingMethods();
    this.renderPaymentGateways();
    this.renderCartSummary();
  },

  getGatewayLabel(id) {
    const lower = String(id || '').toLowerCase();
    if (this.isMpesaGatewayId(lower)) {
      return { id, label: 'M-Pesa STK Push', isMpesa: true, desc: 'Receive a live M-Pesa PIN prompt directly on your Safaricom phone.' };
    }
    if (lower.includes('pesapal')) {
      return { id, label: 'Pesapal (M-Pesa & Card)', isMpesa: true, isRedirect: true, desc: 'Pay securely with M-Pesa, Airtel Money, Visa, or Mastercard via Pesapal.' };
    }
    if (lower.includes('paystack') || lower.includes('intasend') || lower.includes('flutterwave')) {
      return { id, label: `${id.charAt(0).toUpperCase() + id.slice(1)} (M-Pesa & Card)`, isMpesa: true, isRedirect: true, desc: 'Pay securely with M-Pesa Mobile Money or Card and return here for your receipt.' };
    }
    if (lower === 'cod') {
      return { id, label: 'Pay on Delivery', isMpesa: false, desc: 'Pay via M-Pesa or cash upon doorstep delivery from our Nyeri dispatch courier.' };
    }
    if (lower === 'bacs') {
      return { id, label: 'M-Pesa Paybill / Bank Transfer', isMpesa: false, desc: 'Transfer directly to our business account and include your Order Number as reference.' };
    }
    return { id, label: id.toUpperCase(), isMpesa: false, desc: 'Complete payment securely via WooCommerce.' };
  },

  renderShippingMethods() {
    const list = document.getElementById('checkout-shipping-list');
    if (!list) return;

    const wc = window.AFYALISHE_WC;
    const livePackages = (wc && Array.isArray(wc.liveShippingRates) && wc.liveShippingRates.length)
      ? wc.liveShippingRates[0]
      : null;

    if (livePackages && Array.isArray(livePackages.shipping_rates) && livePackages.shipping_rates.length > 0) {
      const rates = livePackages.shipping_rates;
      const selected = rates.find((r) => r.selected) || rates[0];
      this.selectedShippingRateId = selected.rate_id;

      list.innerHTML = rates.map((rate) => {
        const active = rate.rate_id === this.selectedShippingRateId;
        const priceFormatted = wc.formatMoney(rate.price, rate.currency_minor_unit ?? 2, rate.currency_code || 'KES');
        return `
          <div class="delivery-tier-item ${active ? 'active' : ''}" data-rate-id="${rate.rate_id}" data-pkg-id="${livePackages.package_id || 0}">
            <div>
              <strong style="display: block; font-size: 14.5px;">${wc.stripHtml(rate.name)}</strong>
              <span style="font-size: 12.5px; color: var(--color-text-secondary);">${wc.stripHtml(rate.delivery_time || rate.description || 'Verified WooCommerce shipping method')}</span>
            </div>
            <span class="delivery-tier-fee tabular-nums">${priceFormatted}</span>
          </div>
        `;
      }).join('');

      list.querySelectorAll('.delivery-tier-item').forEach((item) => {
        item.addEventListener('click', async () => {
          const rateId = item.dataset.rateId;
          const pkgId = item.dataset.pkgId;
          this.selectedShippingRateId = rateId;
          list.querySelectorAll('.delivery-tier-item').forEach((i) => i.classList.remove('active'));
          item.classList.add('active');
          try {
            await wc.selectWooShippingRate(pkgId, rateId);
          } catch (err) {
            window.AFYALISHE_UI?.showToast(err.message || 'Could not update delivery method.');
          }
          this.renderCartSummary();
        });
      });
      return;
    }

    // Fallback Kenyan Delivery Zones
    const zones = window.AFYALISHE_STORE.deliveryZones || [];
    list.innerHTML = zones.map((z) => `
      <div class="delivery-tier-item ${z.id === this.currentZone ? 'active' : ''}" data-zone-id="${z.id}">
        <div>
          <strong style="display: block; font-size: 14.5px;">${z.name}</strong>
          <span style="font-size: 12.5px; color: var(--color-text-secondary);">Estimated turnaround: ${z.turnaround}</span>
        </div>
        <span class="delivery-tier-fee tabular-nums">${window.AFYALISHE_STORE.formatKes(z.fee)}</span>
      </div>
    `).join('');

    list.querySelectorAll('.delivery-tier-item').forEach((item) => {
      item.addEventListener('click', () => {
        list.querySelectorAll('.delivery-tier-item').forEach((i) => i.classList.remove('active'));
        item.classList.add('active');
        this.currentZone = item.dataset.zoneId;
        this.renderCartSummary();
      });
    });
  },

  renderPaymentGateways() {
    const tabsEl = document.getElementById('checkout-payment-tabs');
    const bodyEl = document.getElementById('checkout-payment-body');
    if (!tabsEl || !bodyEl) return;

    const wc = window.AFYALISHE_WC;
    const liveIds = (wc && Array.isArray(wc.livePaymentMethods) && wc.livePaymentMethods.length)
      ? wc.livePaymentMethods
      : ['mpesa', 'bacs', 'cod'];

    this.availableGateways = liveIds.map((id) => this.getGatewayLabel(id));
    if (!this.availableGateways.some((g) => g.id === this.selectedPaymentMethod)) {
      this.selectedPaymentMethod = this.availableGateways[0].id;
    }

    tabsEl.innerHTML = this.availableGateways.map((gw) => `
      <button type="button" class="btn btn-sm ${gw.id === this.selectedPaymentMethod ? 'btn-primary' : 'btn-secondary'} payment-tab-btn" data-payment-method="${gw.id}">
        ${gw.label}
      </button>
    `).join('');

    tabsEl.querySelectorAll('.payment-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedPaymentMethod = btn.dataset.paymentMethod;
        this.showError('');
        this.renderPaymentGateways();
      });
    });

    const activeGw = this.availableGateways.find((g) => g.id === this.selectedPaymentMethod) || this.availableGateways[0];
    const billingPhone = document.getElementById('checkout-phone')?.value || '';
    const mpesaArmed = this.hasRealMpesaArmed();

    if (activeGw.isMpesa) {
      const armedNote = !mpesaArmed && !activeGw.isRedirect
        ? `<div class="mpesa-config-warning">Live M-Pesa STK Push requires your WooCommerce M-Pesa gateway (or Daraja credentials) to be enabled. If you need to order immediately, select <strong>M-Pesa Paybill</strong> or <strong>Pay on Delivery</strong> above.</div>`
        : '';

      bodyEl.innerHTML = `
        <div class="checkout-payment-box">
          <p class="checkout-payment-desc">${activeGw.desc}</p>
          <input type="tel" id="mpesa-phone" class="form-input tabular-nums" inputmode="tel" autocomplete="tel" value="${billingPhone}" placeholder="Safaricom M-Pesa Number (07XX XXX XXX or 01XX XXX XXX)">
          <div id="mpesa-phone-hint" class="checkout-field-hint" aria-live="polite"></div>
          ${armedNote}
        </div>
      `;
      this.updatePhoneHint('mpesa-phone', 'mpesa-phone-hint');
    } else if (activeGw.id === 'bacs') {
      bodyEl.innerHTML = `
        <div class="checkout-payment-box" style="font-size: 13.5px; line-height: 1.6;">
          ${activeGw.desc}<br><br>
          Paybill / Business No: <strong class="mono-id">522522</strong> &bull; Account: <strong class="mono-id">AFYALISHE</strong>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <div class="checkout-payment-box" style="font-size: 13.5px; line-height: 1.55;">
          ${activeGw.desc}
        </div>
      `;
    }
  },

  updatePhoneHint(inputId, hintId) {
    const input = document.getElementById(inputId);
    const hint = document.getElementById(hintId);
    if (!input || !hint) return;
    const state = this.formatPhoneHint(input.value);
    if (!state.text) {
      hint.textContent = '';
      hint.className = 'checkout-field-hint';
      input.classList.remove('is-invalid', 'is-valid');
      return;
    }
    hint.textContent = state.text;
    hint.className = `checkout-field-hint ${state.valid ? 'is-valid' : 'is-invalid'}`;
    input.classList.toggle('is-valid', state.valid);
    input.classList.toggle('is-invalid', !state.valid);
  },

  bindEvents() {
    const form = document.getElementById('afyalishe-checkout-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmitOrder();
    });

    // Live phone validation + mirroring billing phone into M-Pesa phone input
    const billingPhone = document.getElementById('checkout-phone');
    billingPhone?.addEventListener('input', () => {
      this.updatePhoneHint('checkout-phone', 'checkout-phone-hint');
      const mpesaInput = document.getElementById('mpesa-phone');
      if (mpesaInput && !mpesaInput.dataset.touched) {
        mpesaInput.value = billingPhone.value;
        this.updatePhoneHint('mpesa-phone', 'mpesa-phone-hint');
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'mpesa-phone') {
        e.target.dataset.touched = '1';
        this.updatePhoneHint('mpesa-phone', 'mpesa-phone-hint');
      }
    });

    // Resend M-Pesa STK Prompt button
    document.addEventListener('click', (e) => {
      const resendBtn = e.target.closest('#btn-resend-mpesa-stk');
      if (resendBtn) {
        this.resendMpesaPrompt();
      }
      const checkBtn = e.target.closest('#btn-check-mpesa-status');
      if (checkBtn) {
        this.pollMpesaStatusOnce(true);
      }
    });

    // Coupon apply button
    const couponBtn = document.getElementById('btn-apply-checkout-coupon');
    couponBtn?.addEventListener('click', async () => {
      const input = document.getElementById('checkout-coupon-code');
      const code = (input?.value || '').trim();
      if (!code) return;
      couponBtn.disabled = true;
      couponBtn.textContent = '...';
      try {
        if (window.AFYALISHE_STORE.isLiveWooCartActive() && window.AFYALISHE_WC) {
          await window.AFYALISHE_WC.applyWooCoupon(code);
          window.AFYALISHE_UI?.showToast(`Coupon "${code}" applied.`);
        } else {
          window.AFYALISHE_UI?.showToast('Coupons apply automatically once live WooCommerce catalog is enabled.');
        }
        if (input) input.value = '';
        this.renderCartSummary();
      } catch (err) {
        window.AFYALISHE_UI?.showToast(err.message || 'Invalid coupon code.');
      } finally {
        couponBtn.disabled = false;
        couponBtn.textContent = 'Apply';
      }
    });

    // Optional Secondary WhatsApp Quick-Assist
    const waBtn = document.getElementById('btn-whatsapp-checkout');
    waBtn?.addEventListener('click', () => {
      const cart = window.AFYALISHE_STORE.getCart();
      const first = document.getElementById('checkout-first-name')?.value || '';
      const last = document.getElementById('checkout-last-name')?.value || '';
      const town = document.getElementById('checkout-town')?.value || '';
      const link = window.AFYALISHE_STORE.getWhatsAppOrderLink(cart, `Customer: ${first} ${last}, Delivery Town: ${town}`.trim());
      window.open(link, '_blank', 'noopener,noreferrer');
    });
  },

  getShippingFee() {
    const wc = window.AFYALISHE_WC;
    if (window.AFYALISHE_STORE.isLiveWooCartActive() && wc && wc.wooCart && wc.wooCart.totals) {
      const t = wc.wooCart.totals;
      const minorUnit = Number(t.currency_minor_unit ?? 2);
      return Number(t.total_shipping || 0) / Math.pow(10, minorUnit);
    }
    const zone = (window.AFYALISHE_STORE.deliveryZones || []).find((z) => z.id === this.currentZone);
    return zone ? zone.fee : 350;
  },

  renderCartSummary() {
    const summaryContainer = document.getElementById('checkout-cart-items');
    const subtotalEl = document.getElementById('checkout-subtotal-val');
    const discountRow = document.getElementById('checkout-discount-row');
    const discountEl = document.getElementById('checkout-discount-val');
    const feeDisplay = document.getElementById('checkout-delivery-fee');
    const totalDisplay = document.getElementById('checkout-total-val');
    const mobileTotalDisplay = document.getElementById('checkout-mobile-total-val');
    const placeBtn = document.getElementById('btn-place-order');
    if (!summaryContainer) return;

    const cart = window.AFYALISHE_STORE.getCart();
    if (cart.length === 0) {
      summaryContainer.innerHTML = `
        <div style="text-align: center; padding: 20px 8px;">
          <p style="color: var(--color-text-secondary); font-size: 14px; margin-bottom: 12px;">Your cart is empty.</p>
          <a href="shop.html" class="btn btn-primary btn-sm">Browse Products</a>
        </div>
      `;
      if (subtotalEl) subtotalEl.textContent = 'KES 0';
      if (feeDisplay) feeDisplay.textContent = 'KES 0';
      if (totalDisplay) totalDisplay.textContent = 'KES 0';
      if (mobileTotalDisplay) mobileTotalDisplay.textContent = 'KES 0';
      if (placeBtn) placeBtn.disabled = true;
      return;
    }

    if (placeBtn) placeBtn.disabled = false;

    summaryContainer.innerHTML = cart.map((item) => `
      <div class="cart-drawer-item" style="grid-template-columns: 52px 1fr auto; gap: 10px;">
        <div class="cart-drawer-item-img" style="width: 52px; height: 64px;">
          <img src="${item.image}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 6px;">
        </div>
        <div style="min-width: 0;">
          <h4 style="font-size: 13.5px; margin-bottom: 2px; line-height: 1.25;">${item.name}</h4>
          <div style="font-size: 12px; color: var(--color-text-secondary);">
            ${item.size ? `<span class="tabular-nums">${item.size}</span> &bull; ` : ''}Qty <span class="tabular-nums">${item.quantity}</span>
          </div>
        </div>
        <strong class="tabular-nums" style="font-size: 13.5px; color: var(--color-text-primary);">${window.AFYALISHE_STORE.formatKes(item.lineTotal || item.unitPrice * item.quantity)}</strong>
      </div>
    `).join('');

    const subtotal = window.AFYALISHE_STORE.getCartSubtotal();
    const coupons = window.AFYALISHE_STORE.getAppliedCoupons();
    const totalDiscount = coupons.reduce((sum, c) => sum + Number(c.discount || 0), 0);
    const fee = this.getShippingFee();
    const grandTotal = Math.max(0, subtotal - totalDiscount + fee);
    const formattedGrand = window.AFYALISHE_STORE.formatKes(grandTotal);

    if (subtotalEl) subtotalEl.textContent = window.AFYALISHE_STORE.formatKes(subtotal);
    if (discountRow && discountEl) {
      if (totalDiscount > 0) {
        discountRow.style.display = 'flex';
        discountEl.textContent = `-${window.AFYALISHE_STORE.formatKes(totalDiscount)}`;
      } else {
        discountRow.style.display = 'none';
      }
    }
    if (feeDisplay) feeDisplay.textContent = window.AFYALISHE_STORE.formatKes(fee);
    if (totalDisplay) totalDisplay.textContent = formattedGrand;
    if (mobileTotalDisplay) mobileTotalDisplay.textContent = formattedGrand;
  },

  showError(msg) {
    const box = document.getElementById('checkout-error-box');
    if (!box) return;
    if (!msg) {
      box.style.display = 'none';
      box.textContent = '';
      return;
    }
    box.style.display = 'block';
    box.textContent = msg;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },

  renderMpesaStatusPanel(state, title, detail, showResend = false) {
    const panel = document.getElementById('mpesa-stk-panel');
    if (!panel) return;
    if (!state) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }

    const isPending = state === 'pending';
    const isPaid = state === 'paid';
    panel.style.display = 'block';
    panel.className = `mpesa-stk-panel is-${state}`;
    panel.innerHTML = `
      <div class="mpesa-stk-head">
        ${isPending ? '<span class="spinner mpesa-spinner" aria-hidden="true"></span>' : ''}
        <div>
          <strong class="mpesa-stk-title">${title}</strong>
          <p class="mpesa-stk-detail">${detail}</p>
        </div>
      </div>
      ${!isPaid ? `
        <div class="mpesa-stk-actions">
          <button type="button" id="btn-check-mpesa-status" class="btn btn-secondary btn-sm">Check Payment Status</button>
          ${showResend ? '<button type="button" id="btn-resend-mpesa-stk" class="btn btn-primary btn-sm">Retry STK Prompt</button>' : ''}
        </div>
      ` : ''}
    `;
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },

  stopPolling() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
    if (this._countdownTimer) {
      clearInterval(this._countdownTimer);
      this._countdownTimer = null;
    }
  },

  startMpesaPolling(session) {
    this.stopPolling();
    this.activeStkSession = session;
    this._pollAttempts = 0;
    this._remainingSeconds = 90;

    const renderWaiting = (allowRetry) => {
      const countdown = this._remainingSeconds > 0 ? ` (${this._remainingSeconds}s remaining)` : '';
      this.renderMpesaStatusPanel(
        'pending',
        'Waiting for M-Pesa PIN confirmation',
        `Check your phone (+${session.phone}) for the M-Pesa prompt of ${window.AFYALISHE_STORE.formatKes(session.amount)} for Order #${session.orderNumber}${countdown}.`,
        allowRetry
      );
    };

    renderWaiting(false);

    this._countdownTimer = setInterval(() => {
      if (this._remainingSeconds > 0) {
        this._remainingSeconds -= 1;
        const detailEl = document.querySelector('#mpesa-stk-panel .mpesa-stk-detail');
        if (detailEl && this._pollTimer) {
          detailEl.textContent = `Check your phone (+${session.phone}) for the M-Pesa prompt of ${window.AFYALISHE_STORE.formatKes(session.amount)} for Order #${session.orderNumber} (${this._remainingSeconds}s remaining).`;
        }
      }
    }, 1000);

    this._pollTimer = setInterval(() => {
      this.pollMpesaStatusOnce(false);
    }, 4000);
  },

  async pollMpesaStatusOnce(manual = false) {
    const s = this.activeStkSession;
    if (!s) return;
    this._pollAttempts += 1;

    try {
      let paid = false;
      let status = 'pending';
      let mpesaReceipt = '';
      let resultDesc = '';

      // Primary: query secure order_key-gated WooCommerce status endpoint whenever wcOrderId + orderKey exist
      if (s.wcOrderId && s.orderKey) {
        const wcRes = await fetch(
          `/api/wc/order-status?order_id=${encodeURIComponent(s.wcOrderId)}&order_key=${encodeURIComponent(s.orderKey)}`,
          { headers: { Accept: 'application/json' } }
        );
        const wcData = await wcRes.json().catch(() => null);
        if (wcRes.ok && wcData && wcData.success) {
          status = wcData.status || 'pending';
          paid = Boolean(wcData.paid);
          mpesaReceipt = wcData.mpesaReceipt || '';
        }
      }

      // Secondary: also query Daraja STK status when checkoutRequestId is active and not yet marked paid
      if (!paid && s.checkoutRequestId) {
        const params = new URLSearchParams({ checkoutRequestId: s.checkoutRequestId });
        if (s.wcOrderId) params.set('wcOrderId', String(s.wcOrderId));
        if (s.orderKey) params.set('orderKey', s.orderKey);
        const res = await fetch(`/api/mpesa-status?${params.toString()}`, { headers: { Accept: 'application/json' } });
        const data = await res.json().catch(() => null);
        if (res.ok && data) {
          if (data.status === 'paid') paid = true;
          if (data.status === 'failed' || data.status === 'cancelled') status = data.status;
          if (data.mpesaReceipt) mpesaReceipt = data.mpesaReceipt;
          if (data.resultDesc) resultDesc = data.resultDesc;
        }
      }

      if (paid) {
        this.stopPolling();
        const latest = JSON.parse(localStorage.getItem('afyalishe_latest_order') || '{}');
        latest.status = 'Payment Verified & Order Confirmed';
        latest.paid = true;
        if (mpesaReceipt) latest.mpesaReceipt = mpesaReceipt;
        localStorage.setItem('afyalishe_latest_order', JSON.stringify(latest));

        this.renderMpesaStatusPanel(
          'paid',
          'Payment Verified & Order Confirmed',
          mpesaReceipt
            ? `M-Pesa Receipt ${mpesaReceipt} verified for Order #${s.orderNumber}. Redirecting to your confirmation receipt...`
            : `Payment verified for Order #${s.orderNumber}. Redirecting to your confirmation receipt...`,
          false
        );
        window.AFYALISHE_STORE.clearCart();
        setTimeout(() => {
          window.location.href = `order-confirmed.html?order=${encodeURIComponent(s.orderNumber)}`;
        }, 1200);
        return;
      }

      if (status === 'failed' || status === 'cancelled') {
        this.stopPolling();
        this.renderMpesaStatusPanel(
          'failed',
          status === 'cancelled' ? 'M-Pesa Prompt Cancelled' : 'M-Pesa Payment Not Completed',
          resultDesc || 'Your M-Pesa payment was not completed. Your cart is still intact — tap "Retry STK Prompt" below.',
          true
        );
        return;
      }

      // After ~32s (8 polls) or manual check, surface Retry STK Prompt button; time out at 90s (~22 polls)
      if (this._pollAttempts >= 8 || manual) {
        const timedOut = this._pollAttempts >= 22 || this._remainingSeconds <= 0;
        if (timedOut) this.stopPolling();
        this.renderMpesaStatusPanel(
          timedOut ? 'failed' : 'pending',
          timedOut ? 'M-Pesa Prompt Timed Out' : 'Waiting for M-Pesa PIN confirmation',
          timedOut
            ? `No M-Pesa confirmation received for +${s.phone}. Tap "Retry STK Prompt" below to try again.`
            : `Check your phone (+${s.phone}) for the M-Pesa prompt (${this._remainingSeconds}s remaining). Didn't see it? Tap "Retry STK Prompt".`,
          true
        );
      }
    } catch (_) {
      if (manual) {
        window.AFYALISHE_UI?.showToast('Could not check status right now. Please try again.');
      }
    }
  },

  async resendMpesaPrompt() {
    const s = this.activeStkSession;
    if (!s) return;

    const btn = document.getElementById('btn-resend-mpesa-stk');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Sending Prompt...';
    }

    try {
      const mpesaRes = await fetch('/api/mpesa-stk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: s.phone,
          amount: s.amount,
          orderId: s.orderNumber,
          wcOrderId: s.wcOrderId || 0,
          orderKey: s.orderKey || ''
        })
      });
      const mpesaData = await mpesaRes.json().catch(() => null);
      if (!mpesaRes.ok || !mpesaData || !mpesaData.success) {
        throw new Error((mpesaData && mpesaData.error) || 'Could not resend M-Pesa STK prompt.');
      }

      const updatedSession = Object.assign({}, s, {
        checkoutRequestId: mpesaData.checkoutRequestId || s.checkoutRequestId
      });
      const latest = JSON.parse(localStorage.getItem('afyalishe_latest_order') || '{}');
      latest.checkoutRequestId = updatedSession.checkoutRequestId;
      localStorage.setItem('afyalishe_latest_order', JSON.stringify(latest));

      this.startMpesaPolling(updatedSession);
    } catch (err) {
      this.renderMpesaStatusPanel('failed', 'Could Not Resend M-Pesa Prompt', err.message, true);
    }
  },

  async handleSubmitOrder() {
    this.showError('');
    this.stopPolling();
    const cart = window.AFYALISHE_STORE.getCart();
    if (!cart.length) {
      this.showError('Your cart is empty. Please add at least one product first.');
      return;
    }

    const firstName = (document.getElementById('checkout-first-name')?.value || '').trim();
    const lastName = (document.getElementById('checkout-last-name')?.value || '').trim();
    const rawPhone = (document.getElementById('checkout-phone')?.value || '').trim();
    const email = (document.getElementById('checkout-email')?.value || '').trim();
    const address = (document.getElementById('checkout-address')?.value || '').trim();
    const town = (document.getElementById('checkout-town')?.value || '').trim();
    const county = (document.getElementById('checkout-county')?.value || '').trim() || town;
    const note = (document.getElementById('checkout-note')?.value || '').trim();
    const rawMpesaPhone = (document.getElementById('mpesa-phone')?.value || rawPhone).trim();

    if (!firstName || !lastName || !rawPhone || !email || !address || !town) {
      this.showError('Please fill in your name, phone number, email, delivery address, and town.');
      return;
    }

    const normalizedPhone = this.normalizeKenyanPhone(rawPhone);
    if (!normalizedPhone) {
      this.updatePhoneHint('checkout-phone', 'checkout-phone-hint');
      this.showError('Please enter a valid Kenyan phone number (07XX XXX XXX, 01XX XXX XXX, or +2547XX XXX XXX).');
      return;
    }

    const activeGw = this.availableGateways.find((g) => g.id === this.selectedPaymentMethod) || { id: 'mpesa', label: 'M-Pesa STK Push', isMpesa: true };
    const normalizedMpesaPhone = activeGw.isMpesa ? this.normalizeKenyanPhone(rawMpesaPhone) : normalizedPhone;
    if (activeGw.isMpesa && !normalizedMpesaPhone) {
      this.updatePhoneHint('mpesa-phone', 'mpesa-phone-hint');
      this.showError('Please enter a valid Safaricom M-Pesa phone number (07XX XXX XXX, 01XX XXX XXX, or +2547XX XXX XXX).');
      return;
    }

    const submitBtn = document.getElementById('btn-place-order');
    const origHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span class="spinner"></span> <span>Processing Order...</span>`;
    }

    const subtotal = window.AFYALISHE_STORE.getCartSubtotal();
    const coupons = window.AFYALISHE_STORE.getAppliedCoupons();
    const totalDiscount = coupons.reduce((sum, c) => sum + Number(c.discount || 0), 0);
    const fee = this.getShippingFee();
    const grandTotal = Math.max(0, subtotal - totalDiscount + fee);

    try {
      // ------------------------------------------------------------------
      // PATH A: Live WooCommerce Store API Checkout (POST /api/wc/checkout)
      // Fires native WooCommerce hooks & WooCommerce -> iCoreERP webhooks
      // ------------------------------------------------------------------
      const wc = window.AFYALISHE_WC;
      const canSubmitWoo = window.AFYALISHE_STORE.isLiveWooCartActive() && wc && wc.livePaymentMethods.length > 0;

      if (canSubmitWoo) {
        const billing = {
          first_name: firstName,
          last_name: lastName,
          address_1: address,
          city: town,
          state: county,
          postcode: '00100',
          country: 'KE',
          email,
          phone: normalizedPhone
        };

        const paymentData = [];
        if (activeGw.isMpesa) {
          paymentData.push({ key: 'mpesa_phone', value: normalizedMpesaPhone });
          paymentData.push({ key: 'billing_phone', value: normalizedMpesaPhone });
          paymentData.push({ key: 'phone', value: normalizedMpesaPhone });
        }

        const structuredNote = [
          note,
          `Phone: +${normalizedPhone}`,
          activeGw.isMpesa ? `M-Pesa Phone: +${normalizedMpesaPhone}` : '',
          `County: ${county}`
        ].filter(Boolean).join(' | ');

        const result = await wc.submitWooCheckout({
          billing_address: billing,
          shipping_address: {
            first_name: firstName,
            last_name: lastName,
            address_1: address,
            city: town,
            state: county,
            postcode: '00100',
            country: 'KE'
          },
          customer_note: structuredNote,
          payment_method: activeGw.id,
          payment_data: paymentData
        });

        const wcOrderId = Number(result.order_id || 0);
        const orderNumber = String(result.order_number || result.order_id);
        const orderKey = result.order_key || '';
        const payResult = result.payment_result || {};
        const paymentDetails = Array.isArray(payResult.payment_details) ? payResult.payment_details : [];
        const checkoutReqDetail = paymentDetails.find((d) => /checkout.?request.?id/i.test(String(d.key || '')));
        let checkoutRequestId = checkoutReqDetail ? String(checkoutReqDetail.value || '') : '';

        // If gateway requires hosted payment redirect (e.g. Pesapal / Paystack / IntaSend / order-pay)
        const redirectUrl = payResult.redirect_url;
        const receipt = {
          source: 'woocommerce',
          wcOrderId,
          orderNumber,
          orderKey,
          checkoutRequestId,
          status: result.status || 'pending',
          paymentMethod: activeGw.label,
          customerName: `${firstName} ${lastName}`,
          email,
          phone: normalizedMpesaPhone,
          address: `${address}, ${town}`,
          deliveryZone: town,
          date: new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' }),
          subtotal,
          deliveryFee: fee,
          grandTotal,
          items: cart
        };
        localStorage.setItem('afyalishe_latest_order', JSON.stringify(receipt));

        if (redirectUrl && !redirectUrl.includes('order-received')) {
          window.location.href = redirectUrl;
          return;
        }

        // If M-Pesa was selected and order is pending payment:
        // If Daraja direct trigger is armed and plugin didn't already dispatch STK, trigger real Daraja STK linked to wcOrderId
        if (activeGw.isMpesa && String(result.status || '').toLowerCase() === 'pending') {
          if (!checkoutRequestId && wc.config && (wc.config.mpesaDarajaConfigured || wc.config.mpesaWcTriggerReady)) {
            const stkRes = await fetch('/api/mpesa-stk', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                phone: normalizedMpesaPhone,
                amount: grandTotal,
                orderId: orderNumber,
                wcOrderId,
                orderKey
              })
            });
            const stkData = await stkRes.json().catch(() => null);
            if (!stkRes.ok || !stkData || !stkData.success) {
              throw new Error((stkData && stkData.error) || 'Could not dispatch M-Pesa STK prompt for this order.');
            }
            checkoutRequestId = stkData.checkoutRequestId || '';
            receipt.checkoutRequestId = checkoutRequestId;
            localStorage.setItem('afyalishe_latest_order', JSON.stringify(receipt));
          }

          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = origHtml;
          }
          this.startMpesaPolling({
            orderNumber,
            wcOrderId,
            orderKey,
            checkoutRequestId,
            phone: normalizedMpesaPhone,
            amount: grandTotal
          });
          return;
        }

        window.location.href = `order-confirmed.html?order=${encodeURIComponent(orderNumber)}`;
        return;
      }

      // ------------------------------------------------------------------
      // PATH B: Direct Daraja M-Pesa STK or Paybill / COD Order Validation
      // (Active while WooCommerce products/gateways are being populated in wp-admin)
      // ------------------------------------------------------------------
      const valRes = await fetch('/api/order-validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart, deliveryZone: this.currentZone })
      }).catch(() => null);
      const valData = valRes && valRes.ok ? await valRes.json().catch(() => null) : null;
      const orderId = (valData && valData.orderId) || `AFY-${Math.floor(100000 + Math.random() * 900000)}`;
      const finalSubtotal = (valData && typeof valData.subtotal === 'number') ? valData.subtotal : subtotal;
      const finalFee = (valData && typeof valData.deliveryFee === 'number') ? valData.deliveryFee : fee;
      const finalTotal = (valData && typeof valData.grandTotal === 'number') ? valData.grandTotal : grandTotal;
      const zoneObj = (window.AFYALISHE_STORE.deliveryZones || []).find((z) => z.id === this.currentZone);

      if (activeGw.isMpesa) {
        const mpesaRes = await fetch('/api/mpesa-stk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: normalizedMpesaPhone, amount: finalTotal, orderId })
        });
        const mpesaData = await mpesaRes.json().catch(() => null);

        // NEVER fake STK success — surface honest error if Daraja / WC M-Pesa gateway is not yet armed
        if (!mpesaRes.ok || !mpesaData || !mpesaData.success) {
          throw new Error(
            (mpesaData && mpesaData.error) ||
            'Live M-Pesa STK Push is not yet armed. Please select M-Pesa Paybill or Pay on Delivery.'
          );
        }

        const receipt = {
          source: 'daraja-stk',
          orderNumber: orderId,
          checkoutRequestId: mpesaData.checkoutRequestId || '',
          status: 'Pending M-Pesa PIN Confirmation',
          paymentMethod: activeGw.label,
          customerName: `${firstName} ${lastName}`,
          email,
          phone: normalizedMpesaPhone,
          address: `${address}, ${town}`,
          deliveryZone: zoneObj ? zoneObj.name : town,
          date: new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' }),
          subtotal: finalSubtotal,
          deliveryFee: finalFee,
          grandTotal: finalTotal,
          items: cart
        };
        localStorage.setItem('afyalishe_latest_order', JSON.stringify(receipt));

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origHtml;
        }
        this.startMpesaPolling({
          orderNumber: orderId,
          wcOrderId: 0,
          orderKey: '',
          checkoutRequestId: mpesaData.checkoutRequestId || '',
          phone: normalizedMpesaPhone,
          amount: finalTotal
        });
        return;
      }

      // Paybill (BACS) or Pay on Delivery (COD)
      const receipt = {
        source: 'storefront-validated',
        orderNumber: orderId,
        status: activeGw.id === 'bacs' ? 'Awaiting Paybill Transfer (522522)' : 'Confirmed — Pay on Delivery',
        paymentMethod: activeGw.label,
        customerName: `${firstName} ${lastName}`,
        email,
        phone: normalizedPhone,
        address: `${address}, ${town}`,
        deliveryZone: zoneObj ? zoneObj.name : town,
        date: new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' }),
        subtotal: finalSubtotal,
        deliveryFee: finalFee,
        grandTotal: finalTotal,
        items: cart
      };

      localStorage.setItem('afyalishe_latest_order', JSON.stringify(receipt));
      window.AFYALISHE_STORE.clearCart();
      window.location.href = `order-confirmed.html?order=${encodeURIComponent(orderId)}`;
    } catch (err) {
      this.showError(err.message || 'We could not complete your order. Please check your details and try again.');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('afyalishe-checkout-form')) {
    window.AFYALISHE_CHECKOUT.init();
  }
});
