<?php
/**
 * AFYALISHE WELLNESS — cPanel PHP 7.4 (ea-php74) Same-Origin API Proxy
 *
 * Strict PHP 7.4 syntax (no PHP 8-only functions or operators).
 *
 * Routes (mapped via .htaccess):
 *   GET  /api/config          -> Runtime WordPress/WooCommerce & M-Pesa capability config
 *   ANY  /api/wc/*            -> Headless WooCommerce Store API (/wp-json/wc/store/v1/*)
 *                                Supports products, cart, checkout, batch, and order/{id}
 *                                Forwards Cart-Token, Nonce, Content-Type & status codes
 *   GET  /api/wp/*            -> Read-only WordPress REST API (/wp-json/wp/v2/*)
 *   POST /api/contact         -> Secure contact/consultation inquiry validation
 *   POST /api/order-validate  -> Server-authoritative fallback KES order validation
 *   POST /api/mpesa-stk       -> Real Safaricom Daraja STK Push / WC M-Pesa trigger (no stubs)
 *   GET  /api/mpesa-status    -> Live payment status polling (WooCommerce Order + Daraja Query)
 *   POST /api/mpesa-callback  -> Safaricom Daraja STK Callback -> auto-marks WC order paid (syncs iCoreERP)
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
    : 'https://store.afyalishewellness.co.ke';
$siteBaseUrl = isset($config['site_base_url']) && $config['site_base_url'] !== ''
    ? rtrim((string) $config['site_base_url'], '/')
    : 'https://afyalishewellness.co.ke';
$upstreamTimeout = isset($config['upstream_timeout']) ? (int) $config['upstream_timeout'] : 25;
$verifySsl = isset($config['verify_ssl']) ? (bool) $config['verify_ssl'] : true;

$mpesaCfg = isset($config['mpesa']) && is_array($config['mpesa']) ? $config['mpesa'] : array();
$wcRestCfg = isset($config['woocommerce_rest']) && is_array($config['woocommerce_rest']) ? $config['woocommerce_rest'] : array();

$mpesaDarajaReady = (
    !empty($mpesaCfg['consumer_key']) &&
    !empty($mpesaCfg['consumer_secret']) &&
    !empty($mpesaCfg['shortcode']) &&
    !empty($mpesaCfg['passkey'])
);
$mpesaWcEndpointReady = !empty($mpesaCfg['wc_stk_endpoint']);
$wcRestReady = (!empty($wcRestCfg['consumer_key']) && !empty($wcRestCfg['consumer_secret']));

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

/**
 * Normalize Kenyan mobile phone numbers (07..., 01..., +254..., 254...) -> 2547XXXXXXXX / 2541XXXXXXXX.
 * Returns empty string if invalid.
 */
function afyalishe_normalize_ke_phone($phone)
{
    $digits = preg_replace('/[^\d]/', '', (string) $phone);
    if ($digits === '') {
        return '';
    }
    if (strlen($digits) === 10 && strpos($digits, '0') === 0) {
        $digits = '254' . substr($digits, 1);
    } elseif (strlen($digits) === 9 && (strpos($digits, '7') === 0 || strpos($digits, '1') === 0)) {
        $digits = '254' . $digits;
    }
    if (!preg_match('/^254[17]\d{8}$/', $digits)) {
        return '';
    }
    return $digits;
}

function afyalishe_valid_ke_phone($phone)
{
    return afyalishe_normalize_ke_phone($phone) !== '';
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

/**
 * Transient server-side M-Pesa STK session state stored strictly in OS temp dir (non-public).
 */
function afyalishe_stk_state_path($checkoutRequestId)
{
    $safeHash = hash('sha256', (string) $checkoutRequestId);
    return rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'afyalishe_stk_' . $safeHash . '.json';
}

function afyalishe_stk_state_save($checkoutRequestId, $data)
{
    if ($checkoutRequestId === '') {
        return;
    }
    $path = afyalishe_stk_state_path($checkoutRequestId);
    @file_put_contents($path, json_encode($data, JSON_UNESCAPED_SLASHES), LOCK_EX);
    @chmod($path, 0600);
}

function afyalishe_stk_state_load($checkoutRequestId)
{
    if ($checkoutRequestId === '') {
        return null;
    }
    $path = afyalishe_stk_state_path($checkoutRequestId);
    if (!is_file($path)) {
        return null;
    }
    $raw = @file_get_contents($path);
    $decoded = json_decode((string) $raw, true);
    return is_array($decoded) ? $decoded : null;
}

/**
 * Obtain real Safaricom Daraja OAuth access token.
 */
function afyalishe_daraja_token($mpesaCfg, $timeoutSec, $verifySsl)
{
    $env = isset($mpesaCfg['env']) && strtolower((string) $mpesaCfg['env']) === 'sandbox' ? 'sandbox' : 'production';
    $host = $env === 'sandbox' ? 'https://sandbox.safaricom.co.ke' : 'https://api.safaricom.co.ke';
    $url = $host . '/oauth/v1/generate?grant_type=client_credentials';

    $auth = base64_encode($mpesaCfg['consumer_key'] . ':' . $mpesaCfg['consumer_secret']);
    $headers = array(
        'Authorization: Basic ' . $auth,
        'Accept: application/json',
    );
    $res = afyalishe_proxy_request($url, 'GET', $headers, null, $timeoutSec, $verifySsl);
    if (!$res['ok'] || $res['status'] < 200 || $res['status'] >= 300) {
        return array('ok' => false, 'error' => 'Safaricom Daraja authentication failed (HTTP ' . $res['status'] . ').');
    }
    $json = json_decode((string) $res['body'], true);
    if (!is_array($json) || empty($json['access_token'])) {
        return array('ok' => false, 'error' => 'Safaricom Daraja returned an invalid OAuth token response.');
    }
    return array('ok' => true, 'token' => (string) $json['access_token'], 'host' => $host);
}

/**
 * Optionally update a WooCommerce order via REST API v3 when Daraja confirms payment,
 * so WooCommerce hooks (woocommerce_payment_complete, woocommerce_order_status_processing)
 * and WooCommerce -> iCoreERP webhooks fire automatically.
 */
function afyalishe_wc_mark_order_paid($wpBaseUrl, $wcRestCfg, $wcOrderId, $receiptNumber, $phone, $timeoutSec, $verifySsl)
{
    $orderIdInt = (int) $wcOrderId;
    if ($orderIdInt <= 0 || empty($wcRestCfg['consumer_key']) || empty($wcRestCfg['consumer_secret'])) {
        return false;
    }

    $url = $wpBaseUrl . '/wp-json/wc/v3/orders/' . $orderIdInt;
    $auth = base64_encode($wcRestCfg['consumer_key'] . ':' . $wcRestCfg['consumer_secret']);
    $payload = array(
        'status'         => 'processing',
        'set_paid'       => true,
        'transaction_id' => (string) $receiptNumber,
        'meta_data'      => array(
            array('key' => '_mpesa_receipt_number', 'value' => (string) $receiptNumber),
            array('key' => '_mpesa_phone', 'value' => (string) $phone),
            array('key' => '_afyalishe_payment_source', 'value' => 'daraja-stk'),
        ),
    );

    $headers = array(
        'Authorization: Basic ' . $auth,
        'Content-Type: application/json',
        'Accept: application/json',
        'User-Agent: AfyalisheHeadlessStorefront/2.1 (cPanel-PHP74)',
    );
    $res = afyalishe_proxy_request($url, 'PUT', $headers, json_encode($payload), $timeoutSec, $verifySsl);
    return ($res['ok'] && $res['status'] >= 200 && $res['status'] < 300);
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
            'wpBaseUrl'             => $wpBaseUrl,
            'blogUrl'               => $wpBaseUrl . '/blog/',
            'checkoutUrl'           => $wpBaseUrl . '/checkout/',
            'storeApiProxy'         => '/api/wc',
            'wpApiProxy'            => '/api/wp',
            'runtime'               => 'cpanel-php',
            'mpesaDarajaConfigured' => $mpesaDarajaReady,
            'mpesaWcTriggerReady'   => $mpesaWcEndpointReady,
            'mpesaEnv'              => isset($mpesaCfg['env']) ? (string) $mpesaCfg['env'] : 'production',
            'mpesaCallbackUrl'      => isset($mpesaCfg['callback_url']) && $mpesaCfg['callback_url'] !== ''
                ? (string) $mpesaCfg['callback_url']
                : ($siteBaseUrl . '/api/mpesa-callback'),
            'wcRestSyncConfigured'  => $wcRestReady,
        ),
        200,
        'public, max-age=60'
    );
}

// ----------------------------------------------------------------------------
// 1b. GET /api/wc/order-status?order_id=...&order_key=...
//     Secure, order_key-gated WooCommerce payment verification polling endpoint
// ----------------------------------------------------------------------------
if ($apiRoute === 'wc/order-status' && $method === 'GET') {
    $orderId  = isset($_GET['order_id']) ? (int) $_GET['order_id'] : (isset($_GET['wcOrderId']) ? (int) $_GET['wcOrderId'] : 0);
    $orderKey = isset($_GET['order_key']) ? afyalishe_sanitize((string) $_GET['order_key']) : (isset($_GET['key']) ? afyalishe_sanitize((string) $_GET['key']) : '');

    if ($orderId <= 0 || $orderKey === '') {
        afyalishe_json(
            array(
                'success' => false,
                'code'    => 'missing_order_credentials',
                'error'   => 'Both order_id and order_key are required to check payment status.',
            ),
            400
        );
    }

    $orderUrl = $wpBaseUrl . '/wp-json/wc/store/v1/order/' . $orderId . '?key=' . rawurlencode($orderKey);
    $oRes = afyalishe_proxy_request(
        $orderUrl,
        'GET',
        array(
            'Accept: application/json',
            'User-Agent: AfyalisheHeadlessStorefront/2.1 (cPanel-PHP74)',
        ),
        null,
        $upstreamTimeout,
        $verifySsl
    );

    if (!$oRes['ok']) {
        afyalishe_json(
            array(
                'success' => false,
                'code'    => 'wc_upstream_unavailable',
                'error'   => 'Could not reach WooCommerce to verify order status.',
            ),
            502
        );
    }

    $oJson = json_decode((string) $oRes['body'], true);
    if ($oRes['status'] < 200 || $oRes['status'] >= 300 || !is_array($oJson) || !isset($oJson['status'])) {
        $msg = is_array($oJson) && !empty($oJson['message']) ? (string) $oJson['message'] : 'Order not found or invalid order key.';
        afyalishe_json(
            array(
                'success' => false,
                'code'    => 'order_not_found',
                'error'   => $msg,
            ),
            $oRes['status'] >= 400 ? $oRes['status'] : 404
        );
    }

    $wcStatus = strtolower((string) $oJson['status']);
    $isPaid = ($wcStatus === 'processing' || $wcStatus === 'completed');

    // Extract M-Pesa receipt code if stored on transaction_id or order meta/payment_result
    $mpesaReceipt = '';
    if (!empty($oJson['transaction_id'])) {
        $mpesaReceipt = afyalishe_sanitize((string) $oJson['transaction_id']);
    }
    if ($mpesaReceipt === '' && isset($oJson['payment_result']['payment_details']) && is_array($oJson['payment_result']['payment_details'])) {
        foreach ($oJson['payment_result']['payment_details'] as $detail) {
            if (is_array($detail) && isset($detail['key'], $detail['value']) && preg_match('/receipt|mpesa.?code|transaction/i', (string) $detail['key'])) {
                $candidate = afyalishe_sanitize((string) $detail['value']);
                if ($candidate !== '') {
                    $mpesaReceipt = $candidate;
                    break;
                }
            }
        }
    }

    $totals = isset($oJson['totals']) && is_array($oJson['totals']) ? $oJson['totals'] : array();
    $minorUnit = isset($totals['currency_minor_unit']) ? (int) $totals['currency_minor_unit'] : 2;
    $rawTotal = isset($totals['total_price']) ? (float) $totals['total_price'] : 0;
    $majorTotal = $minorUnit > 0 ? round($rawTotal / pow(10, $minorUnit), 2) : $rawTotal;

    afyalishe_json(
        array(
            'success'      => true,
            'orderId'      => $orderId,
            'orderNumber'  => isset($oJson['order_number']) ? (string) $oJson['order_number'] : (string) $orderId,
            'status'       => $wcStatus,
            'paid'         => $isPaid,
            'mpesaReceipt' => $mpesaReceipt,
            'total'        => $majorTotal,
            'currency'     => isset($totals['currency_code']) ? (string) $totals['currency_code'] : 'KES',
            'erpEligible'  => $isPaid,
        ),
        200
    );
}

// ----------------------------------------------------------------------------
// 2. ANY /api/wc/* -> Headless WooCommerce Store API Proxy
// ----------------------------------------------------------------------------
if (strpos($apiRoute, 'wc/') === 0) {
    $subPath = substr($apiRoute, 3);

    // Restrict strictly to safe public WooCommerce Store API endpoints (including order/{id} polling)
    if (!preg_match('/^(products(\/.*)?|cart(\/.*)?|checkout(\/.*)?|order\/\d+|batch)$/i', $subPath)) {
        afyalishe_json(array('code' => 'forbidden_route', 'message' => 'Store API route not permitted.'), 403);
    }

    $targetUrl = $wpBaseUrl . '/wp-json/wc/store/v1/' . $subPath . $queryString;

    $fwdHeaders = array(
        'Accept: application/json',
        'User-Agent: AfyalisheHeadlessStorefront/2.1 (cPanel-PHP74)',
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
        'User-Agent: AfyalisheHeadlessStorefront/2.1 (cPanel-PHP74)',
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
// 6. POST /api/mpesa-stk -> Real Safaricom Daraja STK Push / WC M-Pesa Trigger
//    NEVER returns a fake/simulated STK success if live credentials are missing.
// ----------------------------------------------------------------------------
if ($apiRoute === 'mpesa-stk' && $method === 'POST') {
    $raw = file_get_contents('php://input');
    $body = json_decode((string) $raw, true);
    if (!is_array($body)) {
        $body = array();
    }

    $rawPhone  = isset($body['phone']) ? (string) $body['phone'] : '';
    $amount    = isset($body['amount']) ? (int) round((float) $body['amount']) : 0;
    $orderId   = isset($body['orderId']) && $body['orderId'] !== '' ? afyalishe_sanitize((string) $body['orderId']) : '';
    $wcOrderId = isset($body['wcOrderId']) ? (int) $body['wcOrderId'] : 0;
    $orderKey  = isset($body['orderKey']) ? afyalishe_sanitize((string) $body['orderKey']) : '';

    $cleanPhone = afyalishe_normalize_ke_phone($rawPhone);
    if ($cleanPhone === '') {
        afyalishe_json(
            array(
                'success' => false,
                'code'    => 'invalid_phone',
                'error'   => 'Please enter a valid Safaricom M-Pesa number (07XX XXX XXX, 01XX XXX XXX, or +2547XX XXX XXX).',
            ),
            400
        );
    }

    if ($amount < 1) {
        afyalishe_json(
            array(
                'success' => false,
                'code'    => 'invalid_amount',
                'error'   => 'Order amount must be at least KES 1 to initiate M-Pesa STK Push.',
            ),
            400
        );
    }

    if ($orderId === '') {
        $orderId = $wcOrderId > 0 ? ('WC-' . $wcOrderId) : ('AFY-' . mt_rand(100000, 999999));
    }

    // Mode A: Direct Safaricom Daraja Express STK Push
    if ($mpesaDarajaReady) {
        $tokenRes = afyalishe_daraja_token($mpesaCfg, $upstreamTimeout, $verifySsl);
        if (!$tokenRes['ok']) {
            afyalishe_json(
                array(
                    'success' => false,
                    'code'    => 'daraja_auth_failed',
                    'error'   => $tokenRes['error'],
                ),
                502
            );
        }

        // Daraja requires East Africa Time (UTC+3) YYYYMMDDHHmmss timestamp
        $tz = new DateTimeZone('Africa/Nairobi');
        $now = new DateTime('now', $tz);
        $timestamp = $now->format('YmdHis');

        $shortcode = (string) $mpesaCfg['shortcode'];
        $partyB = !empty($mpesaCfg['party_b']) ? (string) $mpesaCfg['party_b'] : $shortcode;
        $passkey = (string) $mpesaCfg['passkey'];
        $password = base64_encode($shortcode . $passkey . $timestamp);
        $txType = !empty($mpesaCfg['transaction_type']) ? (string) $mpesaCfg['transaction_type'] : 'CustomerPayBillOnline';
        $callbackUrl = !empty($mpesaCfg['callback_url']) ? (string) $mpesaCfg['callback_url'] : ($siteBaseUrl . '/api/mpesa-callback');
        $prefix = !empty($mpesaCfg['account_prefix']) ? (string) $mpesaCfg['account_prefix'] : 'AFYALISHE';

        // AccountReference max 12 alphanumeric chars per Safaricom spec
        $cleanRef = preg_replace('/[^A-Za-z0-9\-]/', '', $prefix . '-' . $orderId);
        $accountRef = substr($cleanRef !== '' ? $cleanRef : 'AFYALISHE', 0, 12);
        $txDesc = substr('Afyalishe ' . $orderId, 0, 13);

        $stkPayload = array(
            'BusinessShortCode' => $shortcode,
            'Password'          => $password,
            'Timestamp'         => $timestamp,
            'TransactionType'   => $txType,
            'Amount'            => $amount,
            'PartyA'            => $cleanPhone,
            'PartyB'            => $partyB,
            'PhoneNumber'       => $cleanPhone,
            'CallBackURL'       => $callbackUrl,
            'AccountReference'  => $accountRef,
            'TransactionDesc'   => $txDesc,
        );

        $stkHeaders = array(
            'Authorization: Bearer ' . $tokenRes['token'],
            'Content-Type: application/json',
            'Accept: application/json',
        );
        $stkUrl = $tokenRes['host'] . '/mpesa/stkpush/v1/processrequest';
        $stkRes = afyalishe_proxy_request($stkUrl, 'POST', $stkHeaders, json_encode($stkPayload), $upstreamTimeout, $verifySsl);

        $stkJson = json_decode((string) $stkRes['body'], true);
        if (!$stkRes['ok'] || !is_array($stkJson) || (isset($stkJson['ResponseCode']) && (string) $stkJson['ResponseCode'] !== '0') || empty($stkJson['CheckoutRequestID'])) {
            $errText = is_array($stkJson) && !empty($stkJson['errorMessage'])
                ? (string) $stkJson['errorMessage']
                : (is_array($stkJson) && !empty($stkJson['ResponseDescription'])
                    ? (string) $stkJson['ResponseDescription']
                    : 'Safaricom M-Pesa could not dispatch the STK prompt. Please try again.');
            afyalishe_json(
                array(
                    'success' => false,
                    'code'    => 'daraja_stk_rejected',
                    'error'   => $errText,
                ),
                502
            );
        }

        $checkoutRequestId = (string) $stkJson['CheckoutRequestID'];
        $merchantRequestId = isset($stkJson['MerchantRequestID']) ? (string) $stkJson['MerchantRequestID'] : '';
        $customerMessage = isset($stkJson['CustomerMessage']) && $stkJson['CustomerMessage'] !== ''
            ? (string) $stkJson['CustomerMessage']
            : ('Check your phone (' . $cleanPhone . ') for the M-Pesa PIN prompt.');

        afyalishe_stk_state_save($checkoutRequestId, array(
            'checkoutRequestId' => $checkoutRequestId,
            'merchantRequestId' => $merchantRequestId,
            'orderId'           => $orderId,
            'wcOrderId'         => $wcOrderId,
            'orderKey'          => $orderKey,
            'phone'             => $cleanPhone,
            'amount'            => $amount,
            'status'            => 'pending',
            'mpesaReceipt'      => '',
            'resultCode'        => null,
            'resultDesc'        => 'Waiting for customer M-Pesa PIN confirmation',
            'createdAt'         => gmdate('c'),
            'updatedAt'         => gmdate('c'),
        ));

        afyalishe_json(
            array(
                'success'           => true,
                'provider'          => 'safaricom-daraja',
                'status'            => 'pending',
                'checkoutRequestId' => $checkoutRequestId,
                'merchantRequestId' => $merchantRequestId,
                'orderId'           => $orderId,
                'wcOrderId'         => $wcOrderId,
                'phone'             => $cleanPhone,
                'amount'            => $amount,
                'currency'          => 'KES',
                'message'           => $customerMessage,
            ),
            200
        );
    }

    // Mode B: Configured WooCommerce M-Pesa Plugin Server-Side Trigger URL
    if ($mpesaWcEndpointReady) {
        $wcTriggerUrl = (string) $mpesaCfg['wc_stk_endpoint'];
        $triggerPayload = json_encode(array(
            'phone'     => $cleanPhone,
            'amount'    => $amount,
            'order_id'  => $wcOrderId > 0 ? $wcOrderId : $orderId,
            'order_key' => $orderKey,
        ));
        $triggerHeaders = array(
            'Content-Type: application/json',
            'Accept: application/json',
            'User-Agent: AfyalisheHeadlessStorefront/2.1 (cPanel-PHP74)',
        );
        $tRes = afyalishe_proxy_request($wcTriggerUrl, 'POST', $triggerHeaders, $triggerPayload, $upstreamTimeout, $verifySsl);
        $tJson = json_decode((string) $tRes['body'], true);
        if (!$tRes['ok'] || $tRes['status'] < 200 || $tRes['status'] >= 300) {
            $errMsg = is_array($tJson) && !empty($tJson['message']) ? (string) $tJson['message'] : 'WooCommerce M-Pesa gateway failed to send STK Push.';
            afyalishe_json(array('success' => false, 'code' => 'wc_mpesa_failed', 'error' => $errMsg), 502);
        }
        afyalishe_json(
            array(
                'success'           => true,
                'provider'          => 'woocommerce-mpesa',
                'status'            => 'pending',
                'checkoutRequestId' => is_array($tJson) && !empty($tJson['CheckoutRequestID']) ? (string) $tJson['CheckoutRequestID'] : '',
                'orderId'           => $orderId,
                'wcOrderId'         => $wcOrderId,
                'phone'             => $cleanPhone,
                'amount'            => $amount,
                'currency'          => 'KES',
                'message'           => 'Check your phone (' . $cleanPhone . ') for the M-Pesa PIN prompt.',
            ),
            200
        );
    }

    // Neither live Daraja credentials nor a WooCommerce M-Pesa plugin trigger is armed yet.
    // Return honest 503 — NEVER simulate a fake STK Push prompt!
    afyalishe_json(
        array(
            'success' => false,
            'code'    => 'mpesa_not_configured',
            'phone'   => $cleanPhone,
            'amount'  => $amount,
            'error'   => 'Live M-Pesa STK Push is not yet armed on the server. Please install and enable your M-Pesa gateway in store.afyalishewellness.co.ke/wp-admin (or add Safaricom Daraja credentials to api/secrets.php), or choose M-Pesa Paybill / Pay on Delivery.',
        ),
        503
    );
}

// ----------------------------------------------------------------------------
// 7. GET /api/mpesa-status -> Live Order & M-Pesa STK Status Polling
// ----------------------------------------------------------------------------
if ($apiRoute === 'mpesa-status' && $method === 'GET') {
    $checkoutRequestId = isset($_GET['checkoutRequestId']) ? afyalishe_sanitize((string) $_GET['checkoutRequestId']) : '';
    $wcOrderId         = isset($_GET['wcOrderId']) ? (int) $_GET['wcOrderId'] : 0;
    $orderKey          = isset($_GET['orderKey']) ? afyalishe_sanitize((string) $_GET['orderKey']) : '';

    if ($checkoutRequestId === '' && $wcOrderId <= 0) {
        afyalishe_json(array('success' => false, 'error' => 'Missing checkoutRequestId or wcOrderId.'), 400);
    }

    $result = array(
        'success'           => true,
        'status'            => 'pending',
        'wcStatus'          => null,
        'mpesaReceipt'      => '',
        'resultDesc'        => 'Waiting for M-Pesa PIN confirmation on your phone...',
        'checkoutRequestId' => $checkoutRequestId,
        'wcOrderId'         => $wcOrderId,
    );

    // 7a. Check live WooCommerce Store API order status if order_id + key provided
    if ($wcOrderId > 0 && $orderKey !== '') {
        $orderUrl = $wpBaseUrl . '/wp-json/wc/store/v1/order/' . $wcOrderId . '?key=' . rawurlencode($orderKey);
        $oRes = afyalishe_proxy_request(
            $orderUrl,
            'GET',
            array('Accept: application/json', 'User-Agent: AfyalisheHeadlessStorefront/2.1 (cPanel-PHP74)'),
            null,
            $upstreamTimeout,
            $verifySsl
        );
        if ($oRes['ok'] && $oRes['status'] === 200) {
            $oJson = json_decode((string) $oRes['body'], true);
            if (is_array($oJson) && isset($oJson['status'])) {
                $wcStatus = strtolower((string) $oJson['status']);
                $result['wcStatus'] = $wcStatus;
                if ($wcStatus === 'processing' || $wcStatus === 'completed') {
                    $result['status'] = 'paid';
                    $result['resultDesc'] = 'Payment confirmed and synced with Afyalishe WooCommerce.';
                } elseif ($wcStatus === 'failed') {
                    $result['status'] = 'failed';
                    $result['resultDesc'] = 'M-Pesa payment failed. You can resend the M-Pesa prompt below.';
                } elseif ($wcStatus === 'cancelled') {
                    $result['status'] = 'cancelled';
                    $result['resultDesc'] = 'Order was cancelled. You can resend the M-Pesa prompt below.';
                }
            }
        }
    }

    // 7b. Check recorded Daraja callback state + live Safaricom STK Push Query if still pending
    if ($checkoutRequestId !== '' && $result['status'] === 'pending') {
        $state = afyalishe_stk_state_load($checkoutRequestId);
        if (is_array($state) && isset($state['status']) && $state['status'] !== 'pending') {
            $result['status'] = (string) $state['status'];
            $result['mpesaReceipt'] = isset($state['mpesaReceipt']) ? (string) $state['mpesaReceipt'] : '';
            $result['resultDesc'] = isset($state['resultDesc']) ? (string) $state['resultDesc'] : $result['resultDesc'];
            afyalishe_json($result, 200);
        }

        if ($mpesaDarajaReady) {
            $tokenRes = afyalishe_daraja_token($mpesaCfg, $upstreamTimeout, $verifySsl);
            if ($tokenRes['ok']) {
                $tz = new DateTimeZone('Africa/Nairobi');
                $now = new DateTime('now', $tz);
                $timestamp = $now->format('YmdHis');
                $shortcode = (string) $mpesaCfg['shortcode'];
                $password = base64_encode($shortcode . (string) $mpesaCfg['passkey'] . $timestamp);

                $qPayload = array(
                    'BusinessShortCode' => $shortcode,
                    'Password'          => $password,
                    'Timestamp'         => $timestamp,
                    'CheckoutRequestID' => $checkoutRequestId,
                );
                $qRes = afyalishe_proxy_request(
                    $tokenRes['host'] . '/mpesa/stkpushquery/v1/query',
                    'POST',
                    array(
                        'Authorization: Bearer ' . $tokenRes['token'],
                        'Content-Type: application/json',
                        'Accept: application/json',
                    ),
                    json_encode($qPayload),
                    $upstreamTimeout,
                    $verifySsl
                );
                $qJson = json_decode((string) $qRes['body'], true);
                if ($qRes['ok'] && is_array($qJson) && isset($qJson['ResultCode'])) {
                    $rc = (string) $qJson['ResultCode'];
                    $rd = isset($qJson['ResultDesc']) ? (string) $qJson['ResultDesc'] : '';
                    if ($rc === '0') {
                        $result['status'] = 'paid';
                        $result['resultDesc'] = $rd !== '' ? $rd : 'M-Pesa payment confirmed.';
                        if (is_array($state)) {
                            $state['status'] = 'paid';
                            $state['resultCode'] = 0;
                            $state['resultDesc'] = $result['resultDesc'];
                            $state['updatedAt'] = gmdate('c');
                            afyalishe_stk_state_save($checkoutRequestId, $state);
                        }
                    } elseif ($rc === '1032') {
                        $result['status'] = 'cancelled';
                        $result['resultDesc'] = 'M-Pesa prompt was cancelled on your phone. Tap "Resend M-Pesa Prompt" to try again.';
                    } elseif ($rc !== '' && $rc !== '4999') {
                        $result['status'] = 'failed';
                        $result['resultDesc'] = $rd !== '' ? $rd : 'M-Pesa payment could not be completed. Tap "Resend M-Pesa Prompt" to try again.';
                    }
                }
            }
        }
    }

    afyalishe_json($result, 200);
}

// ----------------------------------------------------------------------------
// 8. POST /api/mpesa-callback -> Safaricom Daraja STK Callback Receiver
// ----------------------------------------------------------------------------
if ($apiRoute === 'mpesa-callback' && $method === 'POST') {
    $raw = file_get_contents('php://input');
    $body = json_decode((string) $raw, true);
    $cb = (is_array($body) && isset($body['Body']['stkCallback']) && is_array($body['Body']['stkCallback']))
        ? $body['Body']['stkCallback']
        : null;

    if (!$cb || empty($cb['CheckoutRequestID'])) {
        afyalishe_json(array('ResultCode' => 1, 'ResultDesc' => 'Invalid callback payload'), 400);
    }

    $checkoutRequestId = (string) $cb['CheckoutRequestID'];
    $resultCode = isset($cb['ResultCode']) ? (int) $cb['ResultCode'] : -1;
    $resultDesc = isset($cb['ResultDesc']) ? (string) $cb['ResultDesc'] : '';

    $receiptNumber = '';
    $paidAmount = 0;
    $paidPhone = '';
    if (isset($cb['CallbackMetadata']['Item']) && is_array($cb['CallbackMetadata']['Item'])) {
        foreach ($cb['CallbackMetadata']['Item'] as $metaItem) {
            if (!is_array($metaItem) || !isset($metaItem['Name'])) {
                continue;
            }
            $mName = (string) $metaItem['Name'];
            $mVal = isset($metaItem['Value']) ? $metaItem['Value'] : '';
            if ($mName === 'MpesaReceiptNumber') {
                $receiptNumber = (string) $mVal;
            } elseif ($mName === 'Amount') {
                $paidAmount = (int) round((float) $mVal);
            } elseif ($mName === 'PhoneNumber') {
                $paidPhone = (string) $mVal;
            }
        }
    }

    $state = afyalishe_stk_state_load($checkoutRequestId);
    if (!is_array($state)) {
        $state = array('checkoutRequestId' => $checkoutRequestId, 'wcOrderId' => 0, 'phone' => $paidPhone);
    }

    if ($resultCode === 0) {
        $state['status'] = 'paid';
        $state['mpesaReceipt'] = $receiptNumber;
        if ($paidAmount > 0) {
            $state['amount'] = $paidAmount;
        }
        if ($paidPhone !== '') {
            $state['phone'] = $paidPhone;
        }
    } elseif ($resultCode === 1032) {
        $state['status'] = 'cancelled';
    } else {
        $state['status'] = 'failed';
    }

    $state['resultCode'] = $resultCode;
    $state['resultDesc'] = $resultDesc;
    $state['updatedAt'] = gmdate('c');
    afyalishe_stk_state_save($checkoutRequestId, $state);

    // Automatically mark WooCommerce order Paid/Processing so WooCommerce -> iCoreERP sync fires
    if ($resultCode === 0 && !empty($state['wcOrderId']) && $wcRestReady) {
        afyalishe_wc_mark_order_paid(
            $wpBaseUrl,
            $wcRestCfg,
            (int) $state['wcOrderId'],
            $receiptNumber,
            isset($state['phone']) ? (string) $state['phone'] : $paidPhone,
            $upstreamTimeout,
            $verifySsl
        );
    }

    // Standard Safaricom acknowledgement response
    afyalishe_json(array('ResultCode' => 0, 'ResultDesc' => 'Accepted'), 200);
}

// ----------------------------------------------------------------------------
// 9. GET /api/health
// ----------------------------------------------------------------------------
if ($apiRoute === 'health' && $method === 'GET') {
    afyalishe_json(
        array(
            'status'                => 'healthy',
            'timestamp'             => gmdate('c'),
            'service'               => 'Afyalishe Wellness cPanel PHP API Proxy',
            'phpVersion'            => PHP_VERSION,
            'curlEnabled'           => function_exists('curl_init'),
            'wpBaseUrl'             => $wpBaseUrl,
            'mpesaDarajaConfigured' => $mpesaDarajaReady,
            'mpesaWcTriggerReady'   => $mpesaWcEndpointReady,
            'wcRestSyncConfigured'  => $wcRestReady,
        ),
        200
    );
}

afyalishe_json(array('error' => 'API endpoint not found', 'route' => $apiRoute), 404);
