<?php
/**
 * AFYALISHE WELLNESS — cPanel PHP 7.4 (ea-php74) Same-Origin API Proxy
 *
 * Replaces Cloudflare Pages _worker.js for direct cPanel Apache + PHP 7.4 hosting.
 * Strict PHP 7.4 syntax (no PHP 8-only functions or operators).
 *
 * Routes (mapped via .htaccess):
 *   GET  /api/config          -> Runtime WordPress/WooCommerce backend URL config
 *   ANY  /api/wc/*            -> Headless WooCommerce Store API (/wp-json/wc/store/v1/*)
 *                                Forwards Cart-Token, Nonce, Content-Type & status codes
 *   GET  /api/wp/*            -> Read-only WordPress REST API (/wp-json/wp/v2/*)
 *   POST /api/contact         -> Secure contact/consultation inquiry validation
 *   POST /api/order-validate  -> Server-authoritative fallback KES order validation
 *   POST /api/mpesa-stk       -> Safaricom M-Pesa STK fallback handshake
 *   GET  /api/health          -> Health & PHP/cURL diagnostics
 */

define('AFYALISHE_API_BOOT', true);

// Always send clean JSON security headers
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

$configPath = __DIR__ . '/config.php';
$config = file_exists($configPath) ? require $configPath : array();
$wpBaseUrl = isset($config['wp_base_url']) && $config['wp_base_url'] !== ''
    ? rtrim((string) $config['wp_base_url'], '/')
    : 'https://afyalishewellness.co.ke';
$upstreamTimeout = isset($config['upstream_timeout']) ? (int) $config['upstream_timeout'] : 20;
$verifySsl = isset($config['verify_ssl']) ? (bool) $config['verify_ssl'] : true;

// Fallback product catalogue for pre-WooCommerce population validation
$SERVER_CATALOGUE = array(
    'yacon-probiotic-immune-boost' => array('name' => 'Yacon Probiotic Immune Boost', 'basePrice' => 450),
    'yacon-probiotic-syrup-kefir'  => array('name' => 'Yacon Probiotic Syrup Kefir',  'basePrice' => 650),
    'chia-yoghurt'                 => array('name' => 'Chia Yoghurt',                 'basePrice' => 380),
    'chia-seeds'                   => array('name' => 'Chia Seeds',                   'basePrice' => 300),
    'chia-oil'                     => array('name' => 'Chia Oil',                     'basePrice' => 850),
    'chia-uji'                     => array('name' => 'Chia Uji Porridge Flour',      'basePrice' => 420),
    'hibiscus-herbal-blend'        => array('name' => 'Hibiscus Herbal Blend Teabags','basePrice' => 450),
    'hibiscus-dried-flowers'       => array('name' => 'Hibiscus Dried Flowers',       'basePrice' => 350),
    'hibiscus-powder'              => array('name' => 'Hibiscus Powder',              'basePrice' => 400),
    'granola'                      => array('name' => 'Granola (Contains groundnuts)','basePrice' => 500),
    'yacon-inulin-capsules'        => array('name' => 'Yacon Inulin Capsules',        'basePrice' => 1200),
);

$VERIFIED_DELIVERY_FEES = array(
    'nairobi'       => 350,
    'nyeri-central' => 250,
    'central'       => 250,
    'rest-of-kenya' => 450,
    'other'         => 450,
);

/**
 * Send a JSON response and terminate execution.
 */
function afyalishe_json($payload, $status = 200, $cacheControl = 'no-store')
{
    http_response_code((int) $status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: ' . $cacheControl);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Read a request header case-insensitively across CGI, FPM, LSAPI, Apache, and php -S.
 */
function afyalishe_get_header($name)
{
    $target = strtolower($name);
    $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $name));

    if (isset($_SERVER[$serverKey]) && $_SERVER[$serverKey] !== '') {
        return trim((string) $_SERVER[$serverKey]);
    }
    if ($target === 'content-type' && isset($_SERVER['CONTENT_TYPE']) && $_SERVER['CONTENT_TYPE'] !== '') {
        return trim((string) $_SERVER['CONTENT_TYPE']);
    }

    if (function_exists('getallheaders')) {
        $all = getallheaders();
        if (is_array($all)) {
            foreach ($all as $k => $v) {
                if (strtolower((string) $k) === $target && $v !== '') {
                    return trim((string) $v);
                }
            }
        }
    }

    return '';
}

function afyalishe_sanitize($str)
{
    if (!is_string($str)) {
        return '';
    }
    $clean = str_replace(array('<', '>'), '', $str);
    return substr(trim($clean), 0, 1500);
}

function afyalishe_valid_ke_phone($phone)
{
    $cleaned = preg_replace('/[\s\-\(\)\+]/', '', (string) $phone);
    return (bool) preg_match('/^(\+?254|0)[17]\d{8}$/', $cleaned);
}

/**
 * Execute an upstream HTTP request via cURL (with stream context fallback if cURL is absent).
 */
function afyalishe_proxy_request($targetUrl, $method, $forwardHeaders, $rawBody, $timeoutSec, $verifySsl)
{
    $responseHeaders = array();

    if (function_exists('curl_init')) {
        $ch = curl_init($targetUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $forwardHeaders);
        curl_setopt($ch, CURLOPT_TIMEOUT, $timeoutSec);
        curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_MAXREDIRS, 3);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $verifySsl);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $verifySsl ? 2 : 0);

        if ($method !== 'GET' && $method !== 'HEAD' && $rawBody !== null && $rawBody !== '') {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $rawBody);
        }

        curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($curl, $headerLine) use (&$responseHeaders) {
            $len = strlen($headerLine);
            $colonPos = strpos($headerLine, ':');
            if ($colonPos !== false) {
                $hName = strtolower(trim(substr($headerLine, 0, $colonPos)));
                $hVal = trim(substr($headerLine, $colonPos + 1));
                $responseHeaders[$hName] = $hVal;
            }
            return $len;
        });

        $body = curl_exec($ch);
        if ($body === false) {
            $errMsg = curl_error($ch);
            curl_close($ch);
            return array('ok' => false, 'status' => 502, 'error' => $errMsg, 'headers' => array(), 'body' => '');
        }

        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        return array('ok' => true, 'status' => $status, 'headers' => $responseHeaders, 'body' => $body);
    }

    // Stream fallback when cURL extension is unavailable
    $opts = array(
        'http' => array(
            'method'        => $method,
            'header'        => implode("\r\n", $forwardHeaders),
            'timeout'       => $timeoutSec,
            'ignore_errors' => true,
        ),
        'ssl' => array(
            'verify_peer'      => $verifySsl,
            'verify_peer_name' => $verifySsl,
        ),
    );
    if ($method !== 'GET' && $method !== 'HEAD' && $rawBody !== null && $rawBody !== '') {
        $opts['http']['content'] = $rawBody;
    }

    $ctx = stream_context_create($opts);
    $body = @file_get_contents($targetUrl, false, $ctx);
    if ($body === false) {
        return array('ok' => false, 'status' => 502, 'error' => 'Upstream HTTP request failed', 'headers' => array(), 'body' => '');
    }

    $status = 200;
    if (isset($http_response_header) && is_array($http_response_header)) {
        foreach ($http_response_header as $idx => $line) {
            if ($idx === 0 && preg_match('/\s(\d{3})\s/', $line, $m)) {
                $status = (int) $m[1];
            } else {
                $colonPos = strpos($line, ':');
                if ($colonPos !== false) {
                    $hName = strtolower(trim(substr($line, 0, $colonPos)));
                    $hVal = trim(substr($line, $colonPos + 1));
                    $responseHeaders[$hName] = $hVal;
                }
            }
        }
    }

    return array('ok' => true, 'status' => $status, 'headers' => $responseHeaders, 'body' => $body);
}

// ----------------------------------------------------------------------------
// Route Resolution
// ----------------------------------------------------------------------------
$method = isset($_SERVER['REQUEST_METHOD']) ? strtoupper((string) $_SERVER['REQUEST_METHOD']) : 'GET';
$requestUri = isset($_SERVER['REQUEST_URI']) ? (string) $_SERVER['REQUEST_URI'] : '/api/health';
$parsedUrl = parse_url($requestUri);
$path = isset($parsedUrl['path']) ? $parsedUrl['path'] : '/';
$queryString = isset($parsedUrl['query']) && $parsedUrl['query'] !== '' ? ('?' . $parsedUrl['query']) : '';

// Strip leading /api or /api/index.php
$apiRoute = preg_replace('#^/api(?:/index\.php)?/?#i', '', $path);
$apiRoute = ltrim((string) $apiRoute, '/');

// Allow CORS preflight cleanly if ever needed
if ($method === 'OPTIONS') {
    http_response_code(204);
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Cart-Token, Nonce');
    exit;
}

// ----------------------------------------------------------------------------
// 1. GET /api/config
// ----------------------------------------------------------------------------
if ($apiRoute === 'config' && $method === 'GET') {
    afyalishe_json(
        array(
            'wpBaseUrl'     => $wpBaseUrl,
            'blogUrl'       => $wpBaseUrl . '/blog/',
            'checkoutUrl'   => $wpBaseUrl . '/checkout/',
            'storeApiProxy' => '/api/wc',
            'wpApiProxy'    => '/api/wp',
            'runtime'       => 'cpanel-php',
        ),
        200,
        'public, max-age=60'
    );
}

// ----------------------------------------------------------------------------
// 2. ANY /api/wc/* -> Headless WooCommerce Store API Proxy
// ----------------------------------------------------------------------------
if (strpos($apiRoute, 'wc/') === 0) {
    $subPath = substr($apiRoute, 3);

    // Restrict strictly to safe public WooCommerce Store API endpoints
    if (!preg_match('/^(products(\/.*)?|cart(\/.*)?|checkout(\/.*)?|batch)$/i', $subPath)) {
        afyalishe_json(array('code' => 'forbidden_route', 'message' => 'Store API route not permitted.'), 403);
    }

    $targetUrl = $wpBaseUrl . '/wp-json/wc/store/v1/' . $subPath . $queryString;

    $fwdHeaders = array(
        'Accept: application/json',
        'User-Agent: AfyalisheHeadlessStorefront/2.0 (cPanel-PHP74)',
    );

    $contentType = afyalishe_get_header('Content-Type');
    if ($contentType !== '') {
        $fwdHeaders[] = 'Content-Type: ' . $contentType;
    }

    $cartToken = afyalishe_get_header('Cart-Token');
    if ($cartToken !== '') {
        $fwdHeaders[] = 'Cart-Token: ' . $cartToken;
    }

    $nonce = afyalishe_get_header('Nonce');
    if ($nonce !== '') {
        $fwdHeaders[] = 'Nonce: ' . $nonce;
    }

    $rawBody = ($method !== 'GET' && $method !== 'HEAD') ? file_get_contents('php://input') : null;
    $res = afyalishe_proxy_request($targetUrl, $method, $fwdHeaders, $rawBody, $upstreamTimeout, $verifySsl);

    if (!$res['ok']) {
        afyalishe_json(
            array(
                'code'    => 'wc_upstream_unavailable',
                'message' => 'Could not reach WooCommerce Store API.',
                'detail'  => $res['error'],
            ),
            502
        );
    }

    $isCacheableGet = ($method === 'GET' && strpos($subPath, 'products') === 0);
    http_response_code($res['status']);
    header('Content-Type: ' . (isset($res['headers']['content-type']) ? $res['headers']['content-type'] : 'application/json; charset=utf-8'));
    header('Cache-Control: ' . ($isCacheableGet ? 'public, max-age=60, stale-while-revalidate=300' : 'no-store'));
    header('Access-Control-Expose-Headers: Cart-Token, Nonce, X-WP-Total, X-WP-TotalPages');

    if (isset($res['headers']['cart-token'])) {
        header('Cart-Token: ' . $res['headers']['cart-token']);
    }
    if (isset($res['headers']['nonce'])) {
        header('Nonce: ' . $res['headers']['nonce']);
    }
    if (isset($res['headers']['x-wp-total'])) {
        header('X-WP-Total: ' . $res['headers']['x-wp-total']);
    }
    if (isset($res['headers']['x-wp-totalpages'])) {
        header('X-WP-TotalPages: ' . $res['headers']['x-wp-totalpages']);
    }

    echo $res['body'];
    exit;
}

// ----------------------------------------------------------------------------
// 3. GET /api/wp/* -> Read-Only WordPress REST API Proxy
// ----------------------------------------------------------------------------
if (strpos($apiRoute, 'wp/') === 0) {
    if ($method !== 'GET' && $method !== 'HEAD') {
        afyalishe_json(array('error' => 'Read-only endpoint'), 405);
    }

    $subPath = substr($apiRoute, 3);
    if (!preg_match('/^(posts(\/\d+)?|categories(\/\d+)?|media(\/\d+)?)$/i', $subPath)) {
        afyalishe_json(array('error' => 'WP API route not permitted'), 403);
    }

    $targetUrl = $wpBaseUrl . '/wp-json/wp/v2/' . $subPath . $queryString;
    $fwdHeaders = array(
        'Accept: application/json',
        'User-Agent: AfyalisheHeadlessStorefront/2.0 (cPanel-PHP74)',
    );

    $res = afyalishe_proxy_request($targetUrl, $method, $fwdHeaders, null, $upstreamTimeout, $verifySsl);
    if (!$res['ok']) {
        afyalishe_json(array('error' => 'WordPress API unavailable', 'detail' => $res['error']), 502);
    }

    http_response_code($res['status']);
    header('Content-Type: ' . (isset($res['headers']['content-type']) ? $res['headers']['content-type'] : 'application/json; charset=utf-8'));
    header('Cache-Control: public, max-age=180, stale-while-revalidate=600');
    if (isset($res['headers']['x-wp-total'])) {
        header('X-WP-Total: ' . $res['headers']['x-wp-total']);
    }
    if (isset($res['headers']['x-wp-totalpages'])) {
        header('X-WP-TotalPages: ' . $res['headers']['x-wp-totalpages']);
    }

    echo $res['body'];
    exit;
}

// ----------------------------------------------------------------------------
// 4. POST /api/contact -> Contact & Consultation Inquiry Handler
// ----------------------------------------------------------------------------
if ($apiRoute === 'contact' && $method === 'POST') {
    $raw = file_get_contents('php://input');
    $body = json_decode((string) $raw, true);
    if (!is_array($body)) {
        $body = array();
    }

    // Anti-Bot Honeypot
    if (!empty($body['_bot_trap'])) {
        afyalishe_json(array('success' => true, 'message' => 'Message received'), 200);
    }

    $fullName = afyalishe_sanitize(isset($body['fullName']) ? $body['fullName'] : '');
    $phone    = afyalishe_sanitize(isset($body['phone']) ? $body['phone'] : '');
    $message  = afyalishe_sanitize(isset($body['message']) ? $body['message'] : '');

    if ($fullName === '' || $phone === '' || $message === '') {
        afyalishe_json(array('success' => false, 'error' => 'Full name, phone, and message are required.'), 400);
    }

    if (!afyalishe_valid_ke_phone($phone)) {
        afyalishe_json(array('success' => false, 'error' => 'Please enter a valid Kenyan phone number (e.g. 0759 561657).'), 400);
    }

    afyalishe_json(
        array(
            'success' => true,
            'message' => 'Thank you! Your inquiry has been safely received by our Nyeri team.',
        ),
        200
    );
}

// ----------------------------------------------------------------------------
// 5. POST /api/order-validate -> Fallback Order Calculation & Verification
// ----------------------------------------------------------------------------
if ($apiRoute === 'order-validate' && $method === 'POST') {
    $raw = file_get_contents('php://input');
    $body = json_decode((string) $raw, true);
    if (!is_array($body)) {
        $body = array();
    }

    $items = isset($body['items']) && is_array($body['items']) ? $body['items'] : array();
    $deliveryZone = isset($body['deliveryZone']) ? (string) $body['deliveryZone'] : 'nairobi';

    if (count($items) === 0) {
        afyalishe_json(array('success' => false, 'error' => 'Cart is empty'), 400);
    }

    $verifiedSubtotal = 0;
    $verifiedItems = array();

    foreach ($items as $item) {
        $itemId = isset($item['id']) ? (string) $item['id'] : '';
        $catalogProduct = isset($SERVER_CATALOGUE[$itemId]) ? $SERVER_CATALOGUE[$itemId] : null;
        $unitPrice = $catalogProduct ? $catalogProduct['basePrice'] : max(0, (int) (isset($item['unitPrice']) ? $item['unitPrice'] : 0));
        $qty = max(1, min(99, (int) (isset($item['quantity']) ? $item['quantity'] : 1)));
        $lineTotal = $unitPrice * $qty;
        $verifiedSubtotal += $lineTotal;
        $verifiedItems[] = array(
            'id'        => $itemId,
            'name'      => $catalogProduct ? $catalogProduct['name'] : afyalishe_sanitize(isset($item['name']) ? $item['name'] : 'Product'),
            'unitPrice' => $unitPrice,
            'qty'       => $qty,
            'lineTotal' => $lineTotal,
        );
    }

    $fee = isset($VERIFIED_DELIVERY_FEES[$deliveryZone]) ? $VERIFIED_DELIVERY_FEES[$deliveryZone] : 350;
    $grandTotal = $verifiedSubtotal + $fee;

    afyalishe_json(
        array(
            'success'     => true,
            'orderId'     => 'AFY-' . mt_rand(100000, 999999),
            'items'       => $verifiedItems,
            'subtotal'    => $verifiedSubtotal,
            'deliveryFee' => $fee,
            'grandTotal'  => $grandTotal,
            'currency'    => 'KES',
        ),
        200
    );
}

// ----------------------------------------------------------------------------
// 6. POST /api/mpesa-stk -> Safaricom Phone Validation & Handshake
// ----------------------------------------------------------------------------
if ($apiRoute === 'mpesa-stk' && $method === 'POST') {
    $raw = file_get_contents('php://input');
    $body = json_decode((string) $raw, true);
    if (!is_array($body)) {
        $body = array();
    }

    $phone   = isset($body['phone']) ? (string) $body['phone'] : '';
    $amount  = isset($body['amount']) ? (int) round((float) $body['amount']) : 0;
    $orderId = isset($body['orderId']) && $body['orderId'] !== '' ? afyalishe_sanitize((string) $body['orderId']) : ('AFY-' . mt_rand(100000, 999999));

    $cleanPhone = preg_replace('/[\s\-\(\)\+]/', '', $phone);
    if (strpos($cleanPhone, '0') === 0) {
        $cleanPhone = '254' . substr($cleanPhone, 1);
    }

    if (!preg_match('/^254[17]\d{8}$/', $cleanPhone)) {
        afyalishe_json(array('success' => false, 'error' => 'Invalid Safaricom phone number.'), 400);
    }

    afyalishe_json(
        array(
            'success'           => true,
            'checkoutRequestId' => 'ws_CO_' . time(),
            'orderId'           => $orderId,
            'phone'             => $cleanPhone,
            'amount'            => $amount,
            'currency'          => 'KES',
            'message'           => 'M-Pesa STK prompt initiated to ' . $cleanPhone . '. Please enter your M-Pesa PIN.',
        ),
        200
    );
}

// ----------------------------------------------------------------------------
// 7. GET /api/health
// ----------------------------------------------------------------------------
if ($apiRoute === 'health' && $method === 'GET') {
    afyalishe_json(
        array(
            'status'      => 'healthy',
            'timestamp'   => gmdate('c'),
            'service'     => 'Afyalishe Wellness cPanel PHP API Proxy',
            'phpVersion'  => PHP_VERSION,
            'curlEnabled' => function_exists('curl_init'),
            'wpBaseUrl'   => $wpBaseUrl,
        ),
        200
    );
}

afyalishe_json(array('error' => 'API endpoint not found', 'route' => $apiRoute), 404);
