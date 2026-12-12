/**
 * Cloudflare Pages Global Security & Umami Analytics Middleware
 * Protects Afyalishe Wellness against XSS, Clickjacking, Host poisoning,
 * and injects Umami tracking <script> from environment variables on HTML pages.
 */

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function onRequest(context) {
  const { request, next, env = {} } = context;
  const url = new URL(request.url);

  // 1. Host Header Validation (Anti-DNS Rebinding & Host Poisoning)
  const allowedHosts = [
    'afyalishewellness.co.ke',
    'www.afyalishewellness.co.ke',
    'afyalishe-redesign.pages.dev',
    'localhost',
    '127.0.0.1'
  ];

  const host = url.hostname;
  const isAllowedHost = allowedHosts.some(h => host === h || host.endsWith('.pages.dev'));
  if (!isAllowedHost) {
    return new Response('403 Forbidden: Invalid Host Header', { status: 403 });
  }

  // 2. Reject Obvious Exploits in URL Query (Anti-Traversal & Injection)
  const decodedPath = decodeURIComponent(url.pathname + url.search);
  const suspiciousPatterns = [
    /\.\.\//,
    /<script/i,
    /union\s+select/i,
    /etc\/passwd/i,
    /proc\/self/i,
    /base64_decode/i
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(decodedPath)) {
      return new Response(JSON.stringify({ error: 'Blocked: Malicious request pattern detected' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // 3. Process Request
  const response = await next();

  // 4. Resolve optional Umami configuration from Cloudflare Pages Environment Variables
  const umamiScriptUrl = (env.UMAMI_SCRIPT_URL || '').trim();
  const umamiWebsiteId = (env.UMAMI_WEBSITE_ID || '').trim();
  let umamiOrigin = '';
  if (umamiScriptUrl && umamiWebsiteId) {
    try {
      const parsed = new URL(umamiScriptUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        umamiOrigin = parsed.origin;
      }
    } catch (_) {
      umamiOrigin = '';
    }
  }

  // 5. Inject Enterprise Security Headers on every response (allow configured Umami origin in CSP)
  const scriptOriginToken = umamiOrigin ? ` ${umamiOrigin}` : '';
  const connectOriginToken = umamiOrigin ? ` ${umamiOrigin}` : '';

  const headers = new Headers(response.headers);
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set('Permissions-Policy', 'accelerometer=(), camera=(), microphone=(), geolocation=(), payment=()');
  headers.set(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self' 'unsafe-inline' https://www.youtube.com https://www.google.com https://www.gstatic.com${scriptOriginToken}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://maps.google.com https://www.google.com; connect-src 'self' https://wa.me https://api.afyalishewellness.co.ke https://afyalishe-chat-api.pluviotech99.workers.dev https://*.cloudflare.com${connectOriginToken}; form-action 'self' https://wa.me; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; upgrade-insecure-requests;`
  );

  const contentType = headers.get('Content-Type') || '';
  if (umamiOrigin && contentType.includes('text/html') && typeof HTMLRewriter !== 'undefined') {
    const scriptTag = `<script defer src="${escapeHtmlAttr(umamiScriptUrl)}" data-website-id="${escapeHtmlAttr(umamiWebsiteId)}"></script>`;
    const rewritable = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
    return new HTMLRewriter()
      .on('head', {
        element(el) {
          el.append(scriptTag, { html: true });
        }
      })
      .transform(rewritable);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
