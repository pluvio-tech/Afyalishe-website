/**
 * AFYALISHE WELLNESS - UI INTERACTIONS
 * Cart drawer, Search modal, Mobile navigation, Toast notifications
 * Adheres to:
 * - Rule 1: No filler badges
 * - Rule 12: Consistent SVG icons (no emojis in headings or toasts)
 * - Rule 18: Tabular numbers
 * - Rule 20: Fast, purposeful feedback
 */

window.AFYALISHE_UI = {
  init() {
    this.initCartDrawer();
    this.initMobileNav();
    this.initSearchModal();
    this.initServiceModal();
    this.initToastSystem();
    this.updateCartBadge();

    window.addEventListener('cart:updated', () => {
      this.updateCartBadge();
      this.renderCartDrawerItems();
    });

    window.addEventListener('wc:cart-synced', () => {
      this.updateCartBadge();
      this.renderCartDrawerItems();
    });

    // Boot Headless WooCommerce & WP REST client globally
    window.AFYALISHE_WC?.init();
  },

  // ------------------------------------------------------------------------
  // 1. Cart Drawer
  // ------------------------------------------------------------------------
  initCartDrawer() {
    const openBtns = document.querySelectorAll('.btn-open-cart, .icon-btn-cart');
    const closeBtn = document.querySelector('.cart-close-btn');
    const overlay = document.querySelector('.cart-overlay:not(.mobile-nav-overlay)');

    if (closeBtn && !closeBtn.classList.contains('drawer-close-btn')) {
      closeBtn.classList.add('drawer-close-btn');
    }

    openBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.openCartDrawer();
      });
    });

    closeBtn?.addEventListener('click', () => this.closeCartDrawer());
    overlay?.addEventListener('click', () => this.closeCartDrawer());

    const waCartBtn = document.getElementById('drawer-whatsapp-btn');
    if (waCartBtn) {
      waCartBtn.addEventListener('click', () => {
        const cart = window.AFYALISHE_STORE.getCart();
        const link = window.AFYALISHE_STORE.getWhatsAppOrderLink(cart);
        window.open(link, '_blank');
      });
    }
  },

  syncBodyScrollLock() {
    const anyOpen = Boolean(
      document.querySelector('.cart-drawer-panel.open, .mobile-nav-drawer.open')
    );
    document.body.classList.toggle('afya-drawer-open', anyOpen);
  },

  openCartDrawer() {
    this.closeMobileNav();
    const overlay = document.querySelector('.cart-overlay:not(.mobile-nav-overlay)');
    const panel = document.querySelector('.cart-drawer-panel:not(.mobile-nav-drawer)');
    if (overlay && panel) {
      overlay.classList.add('open');
      panel.classList.add('open');
      this.syncBodyScrollLock();
      this.renderCartDrawerItems();
    }
  },

  closeCartDrawer() {
    const overlay = document.querySelector('.cart-overlay:not(.mobile-nav-overlay)');
    const panel = document.querySelector('.cart-drawer-panel:not(.mobile-nav-drawer)');
    if (overlay && panel) {
      overlay.classList.remove('open');
      panel.classList.remove('open');
      this.syncBodyScrollLock();
    }
  },

  renderCartDrawerItems() {
    const container = document.getElementById('cart-drawer-items');
    const countBadge = document.getElementById('drawer-items-count');
    const drawerPanel = document.querySelector('.cart-drawer-panel:not(.mobile-nav-drawer)');
    if (!container) return;

    // Normalize drawer heading & footer for full In-Web Shopping Cart
    const heading = drawerPanel?.querySelector('.cart-drawer-head h3');
    if (heading) {
      const count = window.AFYALISHE_STORE.getCartCount();
      heading.innerHTML = `Your Cart <span id="drawer-items-count" class="tabular-nums" style="font-size: 13px; color: var(--color-primary); font-weight: 700; margin-left: 6px;">${count} ${count === 1 ? 'item' : 'items'}</span>`;
    } else if (countBadge) {
      const count = window.AFYALISHE_STORE.getCartCount();
      countBadge.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
    }

    const cart = window.AFYALISHE_STORE.getCart();
    const subtotal = window.AFYALISHE_STORE.getCartSubtotal();
    const coupons = window.AFYALISHE_STORE.getAppliedCoupons();

    // Ensure clean Subtotal + Coupon + Checkout footer
    const foot = drawerPanel?.querySelector('.cart-drawer-foot');
    if (foot) {
      const isWooLive = window.AFYALISHE_STORE.isLiveWooCartActive();
      const couponRow = cart.length > 0
        ? `
          <form id="drawer-coupon-form" style="display: flex; gap: 6px; margin-bottom: 10px;">
            <input type="text" id="drawer-coupon-input" placeholder="Promo or coupon code" aria-label="Coupon code" style="flex: 1; padding: 7px 10px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); font-size: 12.5px; background: #FFFFFF;">
            <button type="submit" class="btn btn-secondary btn-sm" style="padding: 6px 12px; font-size: 12px;">Apply</button>
          </form>
        `
        : '';

      const appliedCouponHtml = coupons.length
        ? coupons.map((c) => `
          <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; color: var(--color-primary); margin-bottom: 6px;">
            <span>Coupon: <strong>${c.code}</strong></span>
            <span class="tabular-nums">-${window.AFYALISHE_STORE.formatKes(c.discount)}</span>
          </div>
        `).join('')
        : '';

      const subtotalRow = cart.length > 0
        ? `
          ${couponRow}
          ${appliedCouponHtml}
          <div style="display: flex; justify-content: space-between; align-items: baseline; padding: 8px 0 12px; border-top: 1px solid var(--color-border-subtle); font-size: 15px;">
            <span style="color: var(--color-text-secondary); font-weight: 500;">Subtotal</span>
            <strong class="tabular-nums" style="font-family: var(--font-heading); font-size: 18px; color: var(--color-text-primary);">${window.AFYALISHE_STORE.formatKes(subtotal)}</strong>
          </div>
        `
        : '';

      const wooHandoffHtml = isWooLive && cart.length > 0
        ? `<a id="woo-native-checkout-link" href="${(window.AFYALISHE_WC && window.AFYALISHE_WC.config.checkoutUrl) || 'https://afyalishewellness.co.ke/checkout/'}" class="btn btn-secondary btn-sm btn-full" style="font-size: 12.5px;">Pay via WooCommerce Checkout</a>`
        : '';

      foot.innerHTML = `
        ${subtotalRow}
        <a href="checkout.html" class="btn btn-primary btn-full ${cart.length === 0 ? 'disabled' : ''}" ${cart.length === 0 ? 'aria-disabled="true" style="opacity:0.5; pointer-events:none;"' : ''}>Proceed to Checkout</a>
        ${wooHandoffHtml}
        <button type="button" class="btn btn-secondary btn-sm btn-full" id="drawer-whatsapp-btn" style="font-size: 12.5px;">Need help? Send Cart on WhatsApp</button>
      `;

      const waBtn = foot.querySelector('#drawer-whatsapp-btn');
      waBtn?.addEventListener('click', () => {
        const link = window.AFYALISHE_STORE.getWhatsAppOrderLink(window.AFYALISHE_STORE.getCart());
        window.open(link, '_blank', 'noopener,noreferrer');
      });

      const couponForm = foot.querySelector('#drawer-coupon-form');
      couponForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = couponForm.querySelector('#drawer-coupon-input');
        const code = (input?.value || '').trim();
        if (!code) return;
        const btn = couponForm.querySelector('button[type="submit"]');
        if (btn) {
          btn.disabled = true;
          btn.textContent = '...';
        }
        try {
          if (window.AFYALISHE_STORE.isLiveWooCartActive() && window.AFYALISHE_WC) {
            await window.AFYALISHE_WC.applyWooCoupon(code);
            this.showToast(`Coupon "${code}" applied.`);
          } else {
            this.showToast('Coupons apply automatically once live WooCommerce checkout is enabled.');
          }
          if (input) input.value = '';
        } catch (err) {
          this.showToast(err.message || `Coupon "${code}" could not be applied.`);
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Apply';
          }
        }
      });
    }

    if (cart.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 48px 16px;">
          <h4 style="margin-bottom: 6px;">Your cart is empty</h4>
          <p style="font-size: 13.5px; color: var(--color-text-secondary); margin-bottom: 16px;">
            Explore our probiotic drinks, cold-pressed chia oil, and herbal teas.
          </p>
          <a href="shop.html" class="btn btn-primary btn-sm" onclick="window.AFYALISHE_UI.closeCartDrawer()">Shop All Products</a>
        </div>
      `;
      return;
    }

    let html = '';
    cart.forEach((item, index) => {
      const lineDisplay = window.AFYALISHE_STORE.formatKes(item.lineTotal || (item.unitPrice * item.quantity));
      html += `
        <div class="cart-drawer-item">
          <div class="cart-drawer-item-img">
            <img src="${item.image}" alt="${item.name}" style="object-fit: cover; border-radius: 6px;">
          </div>
          <div style="min-width: 0;">
            <h4 style="font-size: 14px; margin-bottom: 2px; line-height: 1.25;">${item.name}</h4>
            <div style="font-size: 12px; color: var(--color-text-secondary); margin-bottom: 4px;">
              ${item.size ? `<span class="tabular-nums">${item.size}</span>` : ''}
              ${item.flavour ? ` &bull; ${item.flavour}` : ''}
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
              <div class="cart-stepper">
                <button class="cart-stepper-btn" onclick="window.AFYALISHE_UI.handleDrawerQty(${index}, -1, this)" aria-label="Decrease">&minus;</button>
                <span class="cart-stepper-val tabular-nums">${item.quantity}</span>
                <button class="cart-stepper-btn" onclick="window.AFYALISHE_UI.handleDrawerQty(${index}, 1, this)" aria-label="Increase">+</button>
              </div>
              <strong class="tabular-nums" style="font-size: 13px; color: var(--color-primary);">${lineDisplay}</strong>
            </div>
          </div>
          <div>
            <button class="cart-stepper-btn" style="color: var(--color-allergen);" onclick="window.AFYALISHE_UI.handleDrawerRemove(${index}, this)" title="Remove item" aria-label="Remove item">&times;</button>
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
  },

  async handleDrawerQty(index, delta, btn) {
    if (btn) btn.disabled = true;
    try {
      await window.AFYALISHE_STORE.updateQuantity(index, delta);
    } catch (err) {
      this.showToast(err.message || 'Could not update cart quantity.');
    }
  },

  async handleDrawerRemove(index, btn) {
    if (btn) btn.disabled = true;
    try {
      await window.AFYALISHE_STORE.removeFromCart(index);
      this.showToast('Item removed from cart.');
    } catch (err) {
      this.showToast(err.message || 'Could not remove item.');
    }
  },

  updateCartBadge() {
    const badges = document.querySelectorAll('.cart-count-badge');
    const count = window.AFYALISHE_STORE.getCartCount();
    badges.forEach((b) => {
      b.textContent = count;
      b.style.display = count > 0 ? 'flex' : 'none';
    });
    const mobilePill = document.getElementById('mobile-nav-cart-count');
    if (mobilePill) {
      mobilePill.textContent = String(count);
    }
  },

  // ------------------------------------------------------------------------
  // 2. Universal Mobile & Tablet Pop-Up Sidebar Navigation (<= 1023px)
  // ------------------------------------------------------------------------
  getCurrentRouteKey() {
    const path = (window.location.pathname || '/').replace(/\/+$/, '').toLowerCase();
    const last = path.split('/').pop() || 'index.html';
    return last.replace(/\.html$/, '') || 'index';
  },

  ensureMobileNavDom() {
    let overlay = document.querySelector('.mobile-nav-overlay');
    let panel = document.querySelector('.mobile-nav-drawer');

    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'mobile-nav-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    } else {
      overlay.className = 'mobile-nav-overlay';
    }

    if (!panel) {
      panel = document.createElement('aside');
      panel.className = 'mobile-nav-drawer';
      panel.setAttribute('aria-label', 'Mobile Navigation');
      panel.setAttribute('aria-hidden', 'true');
      document.body.appendChild(panel);
    } else {
      // Remove legacy cart-drawer-panel class and inline right:-320px override
      panel.className = 'mobile-nav-drawer';
      panel.removeAttribute('style');
      panel.setAttribute('aria-label', 'Mobile Navigation');
      panel.setAttribute('aria-hidden', 'true');
    }

    const currentKey = this.getCurrentRouteKey();
    const links = [
      { key: 'index', href: 'index.html', label: 'Home' },
      { key: 'shop', href: 'shop.html', label: 'Shop All 11 Products' },
      { key: 'about', href: 'about.html', label: 'About Us' },
      { key: 'where-to-buy', href: 'where-to-buy.html', label: 'Where to Buy (Stockists)' },
      { key: 'services', href: 'services.html', label: 'Nutritional Services' },
      { key: 'blog', href: 'blog.html', label: 'Blog' },
      { key: 'contact', href: 'contact.html', label: 'Contact' }
    ];

    const cartCount = window.AFYALISHE_STORE ? window.AFYALISHE_STORE.getCartCount() : 0;
    const linksHtml = links.map((l) => {
      const isActive = (l.key === currentKey) || (l.key === 'shop' && currentKey === 'product');
      return `<a href="${l.href}" class="mobile-nav-link${isActive ? ' active' : ''}"${isActive ? ' aria-current="page"' : ''}><span>${l.label}</span></a>`;
    }).join('');

    panel.innerHTML = `
      <div class="cart-drawer-head">
        <h3>Menu</h3>
        <button type="button" class="drawer-close-btn mobile-nav-close" aria-label="Close navigation">&times;</button>
      </div>
      <nav class="mobile-nav-body" aria-label="Mobile Navigation Links">
        ${linksHtml}
      </nav>
      <div class="mobile-nav-foot">
        <button type="button" class="mobile-nav-cart-btn" id="mobile-nav-open-cart">
          <span>View Cart &amp; Checkout</span>
          <span class="mobile-nav-cart-pill" id="mobile-nav-cart-count">${cartCount}</span>
        </button>
        <a href="https://wa.me/254759561657" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp-action btn-sm btn-full">WhatsApp +254 759 561657</a>
      </div>
    `;

    return { overlay, panel };
  },

  openMobileNav() {
    this.closeCartDrawer();
    const overlay = document.querySelector('.mobile-nav-overlay');
    const panel = document.querySelector('.mobile-nav-drawer');
    const hamburger = document.querySelector('.hamburger-btn');
    if (overlay && panel) {
      overlay.classList.add('open');
      panel.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      panel.setAttribute('aria-hidden', 'false');
      hamburger?.setAttribute('aria-expanded', 'true');
      this.syncBodyScrollLock();
    }
  },

  closeMobileNav() {
    const overlay = document.querySelector('.mobile-nav-overlay');
    const panel = document.querySelector('.mobile-nav-drawer');
    const hamburger = document.querySelector('.hamburger-btn');
    if (overlay && panel) {
      overlay.classList.remove('open');
      panel.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      panel.setAttribute('aria-hidden', 'true');
      hamburger?.setAttribute('aria-expanded', 'false');
      this.syncBodyScrollLock();
    }
  },

  initMobileNav() {
    const hamburger = document.querySelector('.hamburger-btn');
    const { overlay, panel } = this.ensureMobileNavDom();

    hamburger?.addEventListener('click', (e) => {
      e.preventDefault();
      if (panel.classList.contains('open')) {
        this.closeMobileNav();
      } else {
        this.openMobileNav();
      }
    });

    overlay.addEventListener('click', () => this.closeMobileNav());
    panel.querySelector('.mobile-nav-close')?.addEventListener('click', () => this.closeMobileNav());

    panel.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', () => this.closeMobileNav());
    });

    panel.querySelector('#mobile-nav-open-cart')?.addEventListener('click', () => {
      this.closeMobileNav();
      setTimeout(() => this.openCartDrawer(), 80);
    });

    // Global Escape key closes whichever drawer is open
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeMobileNav();
        this.closeCartDrawer();
      }
    });

    // Auto-close mobile sidebar if viewport widens to desktop (>= 1024px)
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && panel.classList.contains('open')) {
        this.closeMobileNav();
      }
    });
  },

  // ------------------------------------------------------------------------
  // 3. Search Modal
  // ------------------------------------------------------------------------
  initSearchModal() {
    const openBtns = document.querySelectorAll('.btn-open-search');
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('modal-search-input');
    const resultsContainer = document.getElementById('search-results-list');
    const closeBtn = document.querySelector('.search-modal-close');

    if (!modal) return;

    openBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        modal.classList.add('open');
        setTimeout(() => input?.focus(), 80);
      });
    });

    closeBtn?.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });

    if (input && resultsContainer) {
      input.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        if (query.length < 2) {
          resultsContainer.innerHTML = '<p style="padding: 12px; color: var(--color-text-secondary); font-size: 13.5px;">Type at least 2 characters to search...</p>';
          return;
        }

        const matches = window.AFYALISHE_STORE.products.filter(
          (p) => p.name.toLowerCase().includes(query) || p.description.toLowerCase().includes(query)
        );

        if (matches.length === 0) {
          resultsContainer.innerHTML = `<p style="padding: 12px; color: var(--color-text-secondary); font-size: 13.5px;">No products found matching "${query}".</p>`;
          return;
        }

        let html = '';
        matches.forEach((p) => {
          html += `
            <a href="product.html?id=${p.id}" style="display: flex; align-items: center; gap: 12px; padding: 10px; border-bottom: 1px solid var(--color-border-subtle); text-decoration: none; color: inherit;">
              <img src="${p.image}" alt="${p.name}" style="width: 44px; height: 44px; object-fit: contain; border-radius: 4px; background: #f7f4f2;">
              <div>
                <strong style="display: block; font-family: var(--font-heading); font-size: 14.5px; color: var(--color-text-primary);">${p.name}</strong>
                <span style="font-size: 12px; color: var(--color-primary);">${p.categoryName}</span>
              </div>
            </a>
          `;
        });
        resultsContainer.innerHTML = html;
      });
    }
  },

  // ------------------------------------------------------------------------
  // 4. Service Enquiry Modal
  // ------------------------------------------------------------------------
  initServiceModal() {
    const modal = document.getElementById('service-enquiry-modal');
    if (!modal) return;

    const closeBtn = modal.querySelector('.modal-close-btn');
    closeBtn?.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });

    const form = document.getElementById('service-enquiry-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const serviceName = document.getElementById('service-modal-title')?.textContent || 'Service';
      modal.classList.remove('open');
      this.showToast(`Enquiry for "${serviceName}" received. Our team will contact you.`);
      form.reset();
    });

    document.querySelectorAll('.btn-book-service').forEach((btn) => {
      btn.addEventListener('click', () => {
        const serviceId = btn.dataset.serviceId;
        const service = window.AFYALISHE_STORE.services.find((s) => s.id === serviceId);
        if (service) {
          const titleEl = document.getElementById('service-modal-title');
          const serviceInput = document.getElementById('enquiry-service-input');
          if (titleEl) titleEl.textContent = service.title;
          if (serviceInput) serviceInput.value = service.title;
          modal.classList.add('open');
        }
      });
    });
  },

  // ------------------------------------------------------------------------
  // 5. Toast System (Rule 12: No random emojis, clean feedback)
  // ------------------------------------------------------------------------
  initToastSystem() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.style.cssText = `
        position: fixed;
        bottom: 24px;
        left: 24px;
        z-index: 10001;
        display: flex;
        flex-direction: column;
        gap: 8px;
        pointer-events: none;
      `;
      document.body.appendChild(container);
    }
  },

  showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.style.cssText = `
      background: #FFFFFF;
      color: var(--color-text-primary);
      border-left: 3px solid var(--color-primary);
      padding: 10px 16px;
      border-radius: var(--radius-sm);
      box-shadow: var(--shadow-hover);
      font-size: 13.5px;
      font-weight: 500;
      pointer-events: auto;
      transform: translateY(12px);
      opacity: 0;
      transition: all 0.2s var(--ease-feedback);
      max-width: 360px;
    `;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    }, 10);

    setTimeout(() => {
      toast.style.transform = 'translateY(12px)';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 200);
    }, 3200);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  window.AFYALISHE_UI.init();
});
