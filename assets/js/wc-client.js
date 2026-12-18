/**
 * AFYALISHE WELLNESS — HEADLESS WOOCOMMERCE STORE API & WORDPRESS REST CLIENT
 *
 * Features:
 * - Environment-configurable WordPress/WooCommerce base URL via /api/config
 *   (flips seamlessly from afyalishewellness.co.ke -> store.afyalishewellness.co.ke)
 * - Same-origin Cloudflare Pages Worker proxy (/api/wc/* and /api/wp/*) so
 *   Safari & all browsers work cleanly without CORS or third-party cookie failures
 * - JWT Cart-Token + Nonce session persistence in localStorage
 * - Live WooCommerce products, categories, KES prices, stock, variations & cart sync
 * - Full Store API Checkout (POST /api/wc/checkout) with M-Pesa / redirect support
 * - Live WordPress Blog REST API (/api/wp/posts?_embed) with graceful fallback
 */

(function () {
  'use strict';

  const DEFAULT_WP_BASE = 'https://store.afyalishewellness.co.ke';
  const STORAGE_CART_TOKEN = 'afyalishe_wc_cart_token';
  const STORAGE_NONCE = 'afyalishe_wc_nonce';

  // Safe HTML text extraction using DOMParser (never triggers <img> or blob: URL fetches)
  const stripHtml = (html) => {
    if (!html) return '';
    try {
      const doc = new DOMParser().parseFromString(String(html), 'text/html');
      return (doc.body && doc.body.textContent ? doc.body.textContent : '').replace(/\s+/g, ' ').trim();
    } catch (_) {
      return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    }
  };

  const BLOG_FALLBACK_IMAGES = [
    'assets/products/ads/yacon-probiotic-immune-boost-ad.webp',
    'assets/products/ads/chia-oil-ad.webp',
    'assets/products/ads/hibiscus-herbal-blend-ad.webp',
    'assets/products/ads/chia-yoghurt-ad.webp',
    'assets/products/ads/chia-uji-ad.webp',
    'assets/products/ads/yacon-probiotic-syrup-kefir-ad.webp',
    'assets/products/ads/chia-seeds-ad.webp',
    'assets/products/ads/granola-ad.webp'
  ];

  const pickArticleImage = (title, idx) => {
    const t = String(title || '').toLowerCase();
    if (t.includes('chia oil') || t.includes('omega')) return 'assets/products/ads/chia-oil-ad.webp';
    if (t.includes('chia uji') || t.includes('porridge') || t.includes('millet')) return 'assets/products/ads/chia-uji-ad.webp';
    if (t.includes('yoghurt') || t.includes('yogurt')) return 'assets/products/ads/chia-yoghurt-ad.webp';
    if (t.includes('chia seed')) return 'assets/products/ads/chia-seeds-ad.webp';
    if (t.includes('hibiscus') || t.includes('tea')) return 'assets/products/ads/hibiscus-herbal-blend-ad.webp';
    if (t.includes('kefir')) return 'assets/products/ads/yacon-probiotic-syrup-kefir-ad.webp';
    if (t.includes('inulin') || t.includes('capsule')) return 'assets/products/ads/yacon-inulin-capsules-ad.webp';
    if (t.includes('yacon') || t.includes('probiotic') || t.includes('gut')) return 'assets/products/ads/yacon-probiotic-immune-boost-ad.webp';
    if (t.includes('granola') || t.includes('weight') || t.includes('plate')) return 'assets/products/ads/granola-ad.webp';
    return BLOG_FALLBACK_IMAGES[idx % BLOG_FALLBACK_IMAGES.length];
  };

  const formatMoney = (minorAmount, minorUnit = 2, currencyCode = 'KES') => {
    const val = Number(minorAmount || 0) / Math.pow(10, Number(minorUnit || 0));
    const displayCurrency = currencyCode === 'KES' || currencyCode === 'KSh' ? 'KES' : currencyCode;
    return `${displayCurrency} ${Math.round(val).toLocaleString('en-KE')}`;
  };

  const formatKes = (amount) => {
    const num = Number(amount || 0);
    return `KES ${Math.round(num).toLocaleString('en-KE')}`;
  };

  const client = {
    config: {
      wpBaseUrl: DEFAULT_WP_BASE,
      blogUrl: `${DEFAULT_WP_BASE}/blog/`,
      checkoutUrl: `${DEFAULT_WP_BASE}/checkout/`,
      storeApiProxy: '/api/wc',
      wpApiProxy: '/api/wp'
    },
    cartToken: '',
    nonce: '',
    wooCart: null,
    liveProductsCount: 0,
    livePaymentMethods: [],
    liveShippingRates: [],
    liveCurrency: 'KES',
    isWooLive: false,
    _readyPromise: null,

    init() {
      if (this._readyPromise) return this._readyPromise;

      try {
        this.cartToken = localStorage.getItem(STORAGE_CART_TOKEN) || '';
        this.nonce = localStorage.getItem(STORAGE_NONCE) || '';
      } catch (_) {}

      this._readyPromise = this._bootstrap();
      return this._readyPromise;
    },

    async _bootstrap() {
      // 1. Load runtime config from Worker (/api/config)
      try {
        const res = await fetch('/api/config', { headers: { Accept: 'application/json' } });
        if (res.ok) {
          const cfg = await res.json();
          if (cfg && cfg.wpBaseUrl) {
            this.config = Object.assign({}, this.config, cfg);
          }
        }
      } catch (_) {
        // Local static fallback if Worker isn't running
      }

      // Wire all dynamic WordPress blog links across header/footer immediately
      this.syncBlogLinks();

      // 2. Sync live WooCommerce cart session + products in parallel
      await Promise.allSettled([this.fetchWooCart(), this.syncWooProducts()]);
      window.dispatchEvent(
        new CustomEvent('wc:ready', {
          detail: {
            isWooLive: this.isWooLive,
            liveProductsCount: this.liveProductsCount,
            paymentMethods: this.livePaymentMethods,
            config: this.config
          }
        })
      );
      return this;
    },

    syncBlogLinks() {
      const blogUrl = this.config.blogUrl || `${this.config.wpBaseUrl}/blog/`;
      document.querySelectorAll('[data-wp-blog-link]').forEach((el) => {
        el.setAttribute('href', blogUrl);
      });
      const wooCheckoutBtn = document.getElementById('woo-native-checkout-link');
      if (wooCheckoutBtn) {
        wooCheckoutBtn.setAttribute('href', this.config.checkoutUrl || `${this.config.wpBaseUrl}/checkout/`);
      }
    },

    async wcRequest(path, options = {}) {
      const cleanPath = path.replace(/^\/+/, '');
      const url = `${this.config.storeApiProxy}/${cleanPath}`;
      const method = (options.method || 'GET').toUpperCase();
      const headers = new Headers(options.headers || {});
      headers.set('Accept', 'application/json');

      if (this.cartToken) headers.set('Cart-Token', this.cartToken);
      if (this.nonce) headers.set('Nonce', this.nonce);
      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const res = await fetch(url, {
        method,
        headers,
        body: options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined
      });

      const newToken = res.headers.get('Cart-Token');
      if (newToken) {
        this.cartToken = newToken;
        try {
          localStorage.setItem(STORAGE_CART_TOKEN, newToken);
        } catch (_) {}
      }

      const newNonce = res.headers.get('Nonce');
      if (newNonce) {
        this.nonce = newNonce;
        try {
          localStorage.setItem(STORAGE_NONCE, newNonce);
        } catch (_) {}
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = (data && (data.message || data.error)) || `WooCommerce Store API error (${res.status})`;
        const err = new Error(msg);
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    },

    async fetchWooCart() {
      try {
        const cart = await this.wcRequest('cart');
        this.wooCart = cart;
        this.livePaymentMethods = Array.isArray(cart.payment_methods) ? cart.payment_methods : [];
        this.liveShippingRates = Array.isArray(cart.shipping_rates) ? cart.shipping_rates : [];
        if (cart.totals && cart.totals.currency_code) {
          this.liveCurrency = cart.totals.currency_code;
        }
        window.dispatchEvent(new CustomEvent('wc:cart-synced', { detail: { cart } }));
        return cart;
      } catch (_) {
        return null;
      }
    },

    async syncWooProducts() {
      try {
        const [products, categories] = await Promise.all([
          this.wcRequest('products?per_page=50'),
          this.wcRequest('products/categories?per_page=50').catch(() => [])
        ]);

        if (!Array.isArray(products) || products.length === 0) {
          this.liveProductsCount = 0;
          this.isWooLive = false;
          return [];
        }

        this.liveProductsCount = products.length;
        this.isWooLive = true;

        const existingStore = window.AFYALISHE_STORE;
        if (!existingStore) return products;

        // Index local revamped studio-ad artwork by slug so live Woo products automatically keep our high-res ad imagery if matched
        const localBySlug = new Map();
        (existingStore.products || []).forEach((lp) => {
          localBySlug.set(lp.id, lp);
        });

        const mappedProducts = products.map((wp) => {
          const matchedLocal = localBySlug.get(wp.slug);
          const prices = wp.prices || {};
          const minorUnit = Number(prices.currency_minor_unit ?? 2);
          const currencyCode = prices.currency_code || 'KES';
          const numericPrice = Number(prices.price || 0) / Math.pow(10, minorUnit);

          const primaryCat = (wp.categories && wp.categories[0]) || null;
          const catSlug = primaryCat ? primaryCat.slug : (matchedLocal ? matchedLocal.category : 'all');
          const catName = primaryCat ? stripHtml(primaryCat.name) : (matchedLocal ? matchedLocal.categoryName : 'Functional Foods');

          // Extract variation sizes/flavours from Woo attributes if variable product
          const sizes = [];
          const flavours = [];
          (wp.attributes || []).forEach((attr) => {
            const attrName = (attr.name || '').toLowerCase();
            const terms = (attr.terms || []).map((t) => stripHtml(t.name));
            if (attrName.includes('flavour') || attrName.includes('flavor')) {
              flavours.push(...terms);
            } else if (attrName.includes('size') || attrName.includes('weight') || attrName.includes('volume') || terms.length) {
              sizes.push(...terms);
            }
          });

          const wooImg = wp.images && wp.images[0] ? wp.images[0].src : '';
          const image = wooImg || (matchedLocal ? matchedLocal.image : 'assets/products/ads/chia-oil-ad.webp');

          return {
            id: wp.slug || `wc-${wp.id}`,
            wcId: wp.id,
            wcType: wp.type || 'simple',
            wcVariations: wp.variations || [],
            wcPermalink: wp.permalink || `${this.config.wpBaseUrl}/product/${wp.slug}/`,
            name: stripHtml(wp.name),
            category: catSlug,
            categoryName: catName,
            sizes: sizes.length ? sizes : (matchedLocal ? matchedLocal.sizes : ['Standard']),
            flavours: flavours.length ? flavours : (matchedLocal ? matchedLocal.flavours : []),
            priceNumeric: numericPrice > 0 ? Math.round(numericPrice) : (matchedLocal ? matchedLocal.priceNumeric : 0),
            currencyCode,
            priceText: numericPrice > 0 ? formatMoney(prices.price, minorUnit, currencyCode) : 'Price on request',
            isInStock: wp.is_in_stock !== false,
            isPurchasable: wp.is_purchasable !== false,
            image,
            poster: matchedLocal ? matchedLocal.poster : null,
            accent: matchedLocal ? matchedLocal.accent : '#589038',
            allergenWarning: matchedLocal ? matchedLocal.allergenWarning : null,
            badge: matchedLocal ? matchedLocal.badge : catName,
            description: stripHtml(wp.short_description) || stripHtml(wp.description) || (matchedLocal ? matchedLocal.description : ''),
            suggestedUse: matchedLocal ? matchedLocal.suggestedUse : 'Enjoy daily as part of a balanced whole-food routine',
            highlights: matchedLocal && matchedLocal.highlights ? matchedLocal.highlights : ['100% Natural Kenyan Functional Food', 'Zero artificial additives or preservatives', 'Fresh dispatch from Nyeri, Kenya'],
            details: stripHtml(wp.description) || (matchedLocal ? matchedLocal.details : '')
          };
        });

        existingStore.products = mappedProducts;

        if (Array.isArray(categories) && categories.length > 0) {
          const validCats = categories.filter((c) => c.count > 0 && c.slug !== 'uncategorized');
          if (validCats.length > 0) {
            existingStore.categories = [
              { id: 'all', name: 'All Products' },
              ...validCats.map((c) => ({ id: c.slug, name: stripHtml(c.name) }))
            ];
          }
        }

        window.dispatchEvent(new CustomEvent('wc:catalog-updated', { detail: { products: mappedProducts } }));
        return mappedProducts;
      } catch (_) {
        this.isWooLive = false;
        return [];
      }
    },

    async addWooItem(wcProductId, quantity = 1, variation = []) {
      const payload = { id: Number(wcProductId), quantity: Number(quantity) || 1 };
      if (Array.isArray(variation) && variation.length) {
        payload.variation = variation;
      }
      const cart = await this.wcRequest('cart/add-item', { method: 'POST', body: payload });
      this.wooCart = cart;
      this.livePaymentMethods = Array.isArray(cart.payment_methods) ? cart.payment_methods : this.livePaymentMethods;
      this.liveShippingRates = Array.isArray(cart.shipping_rates) ? cart.shipping_rates : this.liveShippingRates;
      window.dispatchEvent(new CustomEvent('wc:cart-synced', { detail: { cart } }));
      return cart;
    },

    async updateWooItem(itemKey, quantity) {
      const cart = await this.wcRequest('cart/update-item', {
        method: 'POST',
        body: { key: itemKey, quantity: Number(quantity) }
      });
      this.wooCart = cart;
      window.dispatchEvent(new CustomEvent('wc:cart-synced', { detail: { cart } }));
      return cart;
    },

    async removeWooItem(itemKey) {
      const cart = await this.wcRequest('cart/remove-item', {
        method: 'POST',
        body: { key: itemKey }
      });
      this.wooCart = cart;
      window.dispatchEvent(new CustomEvent('wc:cart-synced', { detail: { cart } }));
      return cart;
    },

    async applyWooCoupon(code) {
      const cart = await this.wcRequest('cart/apply-coupon', {
        method: 'POST',
        body: { code: String(code || '').trim() }
      });
      this.wooCart = cart;
      window.dispatchEvent(new CustomEvent('wc:cart-synced', { detail: { cart } }));
      return cart;
    },

    async removeWooCoupon(code) {
      const cart = await this.wcRequest('cart/remove-coupon', {
        method: 'POST',
        body: { code: String(code || '').trim() }
      });
      this.wooCart = cart;
      window.dispatchEvent(new CustomEvent('wc:cart-synced', { detail: { cart } }));
      return cart;
    },

    async selectWooShippingRate(packageId, rateId) {
      const cart = await this.wcRequest('cart/select-shipping-rate', {
        method: 'POST',
        body: { package_id: Number(packageId) || 0, rate_id: String(rateId) }
      });
      this.wooCart = cart;
      this.liveShippingRates = Array.isArray(cart.shipping_rates) ? cart.shipping_rates : [];
      window.dispatchEvent(new CustomEvent('wc:cart-synced', { detail: { cart } }));
      return cart;
    },

    async submitWooCheckout(payload) {
      const result = await this.wcRequest('checkout', {
        method: 'POST',
        body: payload
      });
      await this.fetchWooCart().catch(() => null);
      return result;
    },

    async fetchWooOrderStatus(orderId, orderKey) {
      if (!orderId || !orderKey) return null;
      return this.wcRequest(`order/${encodeURIComponent(orderId)}?key=${encodeURIComponent(orderKey)}`, {
        method: 'GET'
      });
    },

    async fetchWordPressPosts(perPage = 9) {
      try {
        const res = await fetch(`${this.config.wpApiProxy}/posts?per_page=${perPage}&_embed`, {
          headers: { Accept: 'application/json' }
        });
        if (!res.ok) throw new Error(`WP API HTTP ${res.status}`);
        const posts = await res.json();
        if (!Array.isArray(posts) || posts.length === 0) return null;

        return posts.map((post, idx) => {
          const media = post._embedded && post._embedded['wp:featuredmedia'] && post._embedded['wp:featuredmedia'][0];
          const terms = post._embedded && post._embedded['wp:term'] && post._embedded['wp:term'][0];
          const rawCatName = terms && terms[0] ? stripHtml(terms[0].name) : '';
          const catName = (rawCatName && rawCatName.toLowerCase() !== 'uncategorized') ? rawCatName : 'Functional Nutrition';
          const dateObj = post.date ? new Date(post.date) : null;
          const dateStr = dateObj && !Number.isNaN(dateObj.getTime())
            ? dateObj.toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' })
            : '';

          const titleText = stripHtml(post.title && post.title.rendered);
          const rawExcerpt = stripHtml(post.excerpt && post.excerpt.rendered);
          const excerpt = rawExcerpt.length > 160 ? `${rawExcerpt.slice(0, 157)}...` : rawExcerpt;
          const wordCount = stripHtml(post.content && post.content.rendered).split(/\s+/).filter(Boolean).length;
          const readTime = `${Math.max(2, Math.ceil(wordCount / 220))} min read`;

          const wpImageCandidate = media && (media.source_url || (media.media_details && media.media_details.sizes && media.media_details.sizes.medium_large && media.media_details.sizes.medium_large.source_url));
          const safeWpImage = wpImageCandidate && /^https?:\/\//i.test(wpImageCandidate) ? wpImageCandidate : '';

          const postSlug = post.slug ? String(post.slug).replace(/[^a-zA-Z0-9_-]/g, '') : '';
          return {
            id: postSlug || `wp-${post.id}`,
            slug: postSlug,
            wpId: post.id,
            title: titleText,
            date: dateStr,
            readTime,
            excerpt: excerpt || 'Read this functional nutrition article from Afyalishe Wellness.',
            category: catName,
            image: safeWpImage || pickArticleImage(titleText, idx),
            link: postSlug ? `/blog/${encodeURIComponent(postSlug)}` : '/blog',
            externalWpLink: post.link || this.config.blogUrl,
            isLiveWp: true
          };
        });
      } catch (_) {
        return null;
      }
    },

    formatMoney,
    formatKes,
    stripHtml
  };

  window.AFYALISHE_WC = client;
})();
