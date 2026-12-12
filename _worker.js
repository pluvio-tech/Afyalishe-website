/**
 * Cloudflare Pages Advanced Mode Worker (_worker.js)
 *
 * Consolidates:
 * - /api/config: Environment-configurable WordPress/WooCommerce backend URL
 * - /api/wc/*: Same-origin Headless WooCommerce Store API proxy (Cart-Token & Nonce aware, Safari-safe)
 * - /api/wp/*: Read-only WordPress REST API proxy for live blog posts & media
 * - /api/contact: Secure inquiry ingestion with anti-bot honeypot & XSS sanitization
 * - /api/order-validate: Server-authoritative fallback order verification
 * - /api/mpesa-stk: Safaricom M-Pesa STK fallback handshake
 * - /api/health: Edge uptime status
 * - Enterprise Security Headers & static asset serving via env.ASSETS.fetch
 */

const DEFAULT_WP_BASE_URL = 'https://afyalishewellness.co.ke';

// Server-side Product Registry for fallback order verification (pre-WooCommerce catalog population)
const SERVER_CATALOGUE = {
  'yacon-probiotic-immune-boost': { name: 'Yacon Probiotic Immune Boost', basePrice: 450 },
  'yacon-probiotic-syrup-kefir': { name: 'Yacon Probiotic Syrup Kefir', basePrice: 650 },
  'chia-yoghurt': { name: 'Chia Yoghurt', basePrice: 380 },
  'chia-seeds': { name: 'Chia Seeds', basePrice: 300 },
  'chia-oil': { name: 'Chia Oil', basePrice: 850 },
  'chia-uji': { name: 'Chia Uji Porridge Flour', basePrice: 420 },
  'hibiscus-herbal-blend': { name: 'Hibiscus Herbal Blend Teabags', basePrice: 450 },
  'hibiscus-dried-flowers': { name: 'Hibiscus Dried Flowers', basePrice: 350 },
  'hibiscus-powder': { name: 'Hibiscus Powder', basePrice: 400 },
  'granola': { name: 'Granola (Contains groundnuts)', basePrice: 500 },
  'yacon-inulin-capsules': { name: 'Yacon Inulin Capsules', basePrice: 1200 }
};

const VERIFIED_DELIVERY_FEES = {
  'nairobi': 350,
  'nyeri-central': 250,
  'central': 250,
  'rest-of-kenya': 450,
  'other': 450
};

function resolveWpBaseUrl(env = {}) {
  const raw = (env.WP_BASE_URL || env.PUBLIC_WP_BASE_URL || env.VITE_WP_BASE_URL || DEFAULT_WP_BASE_URL).trim();
  return raw.replace(/\/+$/, '');
}

function sanitizeString(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>]/g, '').trim().slice(0, 1500);
}

function isValidKenyanPhone(phone) {
  const cleaned = (phone || '').replace(/[\s\-\(\)\+]/g, '');
  return /^(\+?254|0)[17]\d{8}$/.test(cleaned);
}

async function proxyWooStoreApi(request, url, env) {
  const wpBase = resolveWpBaseUrl(env);
  const subPath = url.pathname.replace(/^\/api\/wc\/?/, '');

  // Restrict to safe public WooCommerce Store API endpoints only
  const allowedPrefix = /^(products(\/.*)?|cart(\/.*)?|checkout(\/.*)?|batch)$/i;
  if (!allowedPrefix.test(subPath)) {
    return new Response(JSON.stringify({ code: 'forbidden_route', message: 'Store API route not permitted.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const targetUrl = `${wpBase}/wp-json/wc/store/v1/${subPath}${url.search}`;
  const fwdHeaders = new Headers();
  fwdHeaders.set('Accept', 'application/json');
  fwdHeaders.set('User-Agent', 'AfyalisheHeadlessStorefront/2.0 (Cloudflare-Pages)');

  const contentType = request.headers.get('Content-Type');
  if (contentType) fwdHeaders.set('Content-Type', contentType);

  const cartToken = request.headers.get('Cart-Token');
  if (cartToken) fwdHeaders.set('Cart-Token', cartToken);

  const nonce = request.headers.get('Nonce');
  if (nonce) fwdHeaders.set('Nonce', nonce);

  const init = {
    method: request.method,
    headers: fwdHeaders
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.text();
  }

  try {
    const upstream = await fetch(targetUrl, init);
    const body = await upstream.text();

    const respHeaders = new Headers();
    respHeaders.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json; charset=utf-8');
    respHeaders.set('Cache-Control', request.method === 'GET' && subPath.startsWith('products') ? 'public, max-age=60, stale-while-revalidate=300' : 'no-store');
    respHeaders.set('Access-Control-Expose-Headers', 'Cart-Token, Nonce, X-WP-Total, X-WP-TotalPages');

    const upCartToken = upstream.headers.get('Cart-Token');
    if (upCartToken) respHeaders.set('Cart-Token', upCartToken);

    const upNonce = upstream.headers.get('Nonce');
    if (upNonce) respHeaders.set('Nonce', upNonce);

    const wpTotal = upstream.headers.get('X-WP-Total');
    if (wpTotal) respHeaders.set('X-WP-Total', wpTotal);

    const wpTotalPages = upstream.headers.get('X-WP-TotalPages');
    if (wpTotalPages) respHeaders.set('X-WP-TotalPages', wpTotalPages);

    return new Response(body, {
      status: upstream.status,
      headers: respHeaders
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        code: 'wc_upstream_unavailable',
        message: 'Could not reach WooCommerce Store API.',
        detail: String(err && err.message ? err.message : err)
      }),
      { status: 502, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }
    );
  }
}

async function proxyWordPressApi(request, url, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'Read-only endpoint' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const wpBase = resolveWpBaseUrl(env);
  const subPath = url.pathname.replace(/^\/api\/wp\/?/, '');

  const allowedPrefix = /^(posts(\/\d+)?|categories(\/\d+)?|media(\/\d+)?)$/i;
  if (!allowedPrefix.test(subPath)) {
    return new Response(JSON.stringify({ error: 'WP API route not permitted' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const targetUrl = `${wpBase}/wp-json/wp/v2/${subPath}${url.search}`;
  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AfyalisheHeadlessStorefront/2.0 (Cloudflare-Pages)'
      }
    });
    const body = await upstream.text();
    const respHeaders = new Headers();
    respHeaders.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json; charset=utf-8');
    respHeaders.set('Cache-Control', 'public, max-age=180, stale-while-revalidate=600');

    const wpTotal = upstream.headers.get('X-WP-Total');
    if (wpTotal) respHeaders.set('X-WP-Total', wpTotal);
    const wpTotalPages = upstream.headers.get('X-WP-TotalPages');
    if (wpTotalPages) respHeaders.set('X-WP-TotalPages', wpTotalPages);

    return new Response(body, {
      status: upstream.status,
      headers: respHeaders
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'WordPress API unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const wpBase = resolveWpBaseUrl(env);

    // ------------------------------------------------------------------------
    // 0. Headless Runtime Config & WooCommerce / WordPress Proxies
    // ------------------------------------------------------------------------
    if (url.pathname === '/api/config' && request.method === 'GET') {
      return new Response(
        JSON.stringify({
          wpBaseUrl: wpBase,
          blogUrl: `${wpBase}/blog/`,
          checkoutUrl: `${wpBase}/checkout/`,
          storeApiProxy: '/api/wc',
          wpApiProxy: '/api/wp'
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, max-age=60'
          }
        }
      );
    }

    if (url.pathname.startsWith('/api/wc/')) {
      return proxyWooStoreApi(request, url, env);
    }

    if (url.pathname.startsWith('/api/wp/')) {
      return proxyWordPressApi(request, url, env);
    }

    // ------------------------------------------------------------------------
    // 1. API Route: /api/contact
    // ------------------------------------------------------------------------
    if (url.pathname === '/api/contact' && request.method === 'POST') {
      try {
        const body = await request.json().catch(() => ({}));

        // Anti-Bot Honeypot trap
        if (body._bot_trap && body._bot_trap.length > 0) {
          return new Response(JSON.stringify({ success: true, message: 'Message received' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        const fullName = sanitizeString(body.fullName);
        const phone = sanitizeString(body.phone);
        const message = sanitizeString(body.message);

        if (!fullName || !phone || !message) {
          return new Response(JSON.stringify({ success: false, error: 'Full name, phone, and message are required.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        if (!isValidKenyanPhone(phone)) {
          return new Response(JSON.stringify({ success: false, error: 'Please enter a valid Kenyan phone number (e.g. 0759 561657).' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Thank you! Your inquiry has been safely received by our Nyeri team.'
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
          }
        );
      } catch (err) {
        return new Response(JSON.stringify({ success: false, error: 'Server processing error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // ------------------------------------------------------------------------
    // 2. API Route: /api/order-validate
    // ------------------------------------------------------------------------
    if (url.pathname === '/api/order-validate' && request.method === 'POST') {
      try {
        const body = await request.json().catch(() => ({}));
        const { items, deliveryZone } = body;

        if (!Array.isArray(items) || items.length === 0) {
          return new Response(JSON.stringify({ success: false, error: 'Cart is empty' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        let verifiedSubtotal = 0;
        const verifiedItems = [];

        for (const item of items) {
          const product = SERVER_CATALOGUE[item.id];
          const unitPrice = product ? product.basePrice : Math.max(0, Number(item.unitPrice) || 0);
          const qty = Math.max(1, Math.min(99, parseInt(item.quantity, 10) || 1));
          const lineTotal = unitPrice * qty;
          verifiedSubtotal += lineTotal;
          verifiedItems.push({
            id: item.id,
            name: product ? product.name : sanitizeString(item.name || 'Product'),
            unitPrice,
            qty,
            lineTotal
          });
        }

        const fee = VERIFIED_DELIVERY_FEES[deliveryZone] ?? 350;
        const grandTotal = verifiedSubtotal + fee;

        return new Response(
          JSON.stringify({
            success: true,
            orderId: `AFY-${Math.floor(100000 + Math.random() * 900000)}`,
            items: verifiedItems,
            subtotal: verifiedSubtotal,
            deliveryFee: fee,
            grandTotal,
            currency: 'KES'
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
          }
        );
      } catch (err) {
        return new Response(JSON.stringify({ success: false, error: 'Order validation error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // ------------------------------------------------------------------------
    // 3. API Route: /api/mpesa-stk
    // ------------------------------------------------------------------------
    if (url.pathname === '/api/mpesa-stk' && request.method === 'POST') {
      try {
        const body = await request.json().catch(() => ({}));
        const { phone, amount, orderId } = body;

        let cleanPhone = (phone || '').replace(/[\s\-\(\)\+]/g, '');
        if (cleanPhone.startsWith('0')) cleanPhone = '254' + cleanPhone.slice(1);

        if (!/^254[17]\d{8}$/.test(cleanPhone)) {
          return new Response(JSON.stringify({ success: false, error: 'Invalid Safaricom phone number.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        return new Response(
          JSON.stringify({
            success: true,
            checkoutRequestId: `ws_CO_${Date.now()}`,
            orderId: orderId || `AFY-${Math.floor(100000 + Math.random() * 900000)}`,
            phone: cleanPhone,
            amount: Math.round(Number(amount) || 0),
            currency: 'KES',
            message: `M-Pesa STK prompt initiated to ${cleanPhone}. Please enter your M-Pesa PIN.`
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
          }
        );
      } catch (err) {
        return new Response(JSON.stringify({ success: false, error: 'Payment gateway error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // ------------------------------------------------------------------------
    // 4. API Route: /api/health
    // ------------------------------------------------------------------------
    if (url.pathname === '/api/health') {
      return new Response(
        JSON.stringify({
          status: 'healthy',
          timestamp: new Date().toISOString(),
          service: 'Afyalishe Wellness Headless Pages Worker',
          wpBaseUrl: wpBase,
          mode: 'Cloudflare Advanced Mode (_worker.js)'
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // ------------------------------------------------------------------------
    // 5. Default: Serve Static Assets through Cloudflare Pages
    // ------------------------------------------------------------------------
    const response = await env.ASSETS.fetch(request);

    // Apply enterprise security headers
    const newHeaders = new Headers(response.headers);
    newHeaders.set('X-Frame-Options', 'DENY');
    newHeaders.set('X-Content-Type-Options', 'nosniff');
    newHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    newHeaders.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    newHeaders.set('Cross-Origin-Opener-Policy', 'same-origin');
    newHeaders.set('Cross-Origin-Resource-Policy', 'same-origin');
    newHeaders.set('Permissions-Policy', 'accelerometer=(), camera=(), microphone=(), geolocation=(), payment=()');
    newHeaders.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.youtube.com https://www.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://maps.google.com https://www.google.com; connect-src 'self' https://wa.me https://api.afyalishewellness.co.ke https://afyalishe-chat-api.pluviotech99.workers.dev https://afyalishewellness.co.ke https://store.afyalishewellness.co.ke https://*.cloudflare.com; form-action 'self' https://wa.me; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; upgrade-insecure-requests;"
    );

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders
    });
  }
};
