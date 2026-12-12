<?php
/**
 * AFYALISHE WELLNESS — cPanel Headless Backend Configuration (PHP 7.4+)
 *
 * Protected from direct public web access both via `.htaccess` AND the
 * AFYALISHE_API_BOOT constant guard below.
 *
 * Sensitive credentials (Safaricom Daraja consumer key/secret/passkey and
 * optional WooCommerce REST API keys) are NEVER stored in this tracked file.
 * Place them in `api/secrets.php` on the server (gitignored + 403-blocked)
 * or provide them via server environment variables.
 */

if (!defined('AFYALISHE_API_BOOT')) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('error' => 'Forbidden'));
    exit;
}

$envWpBase = getenv('WP_BASE_URL');
$defaultWpBase = 'https://store.afyalishewellness.co.ke';

// Load optional server-only secrets file (never committed to Git or bundled in public zips)
$secretsPath = __DIR__ . '/secrets.php';
$secrets = file_exists($secretsPath) ? require $secretsPath : array();
if (!is_array($secrets)) {
    $secrets = array();
}

$envOrSecret = function ($envKey, $secretSection, $secretKey, $default = '') use ($secrets) {
    $envVal = getenv($envKey);
    if ($envVal !== false && trim((string) $envVal) !== '') {
        return trim((string) $envVal);
    }
    if (isset($secrets[$secretSection]) && is_array($secrets[$secretSection]) && isset($secrets[$secretSection][$secretKey])) {
        return trim((string) $secrets[$secretSection][$secretKey]);
    }
    return $default;
};

$wpBase = ($envWpBase !== false && trim((string) $envWpBase) !== '')
    ? rtrim(trim((string) $envWpBase), '/')
    : $defaultWpBase;

return array(
    // Production WordPress + WooCommerce backend subdomain on cPanel
    'wp_base_url' => $wpBase,

    // Public frontend origin (used to construct Daraja CallBackURL)
    'site_base_url' => $envOrSecret('SITE_BASE_URL', 'site', 'base_url', 'https://afyalishewellness.co.ke'),

    // Timeout (seconds) for upstream WordPress / WooCommerce / Safaricom Daraja requests
    'upstream_timeout' => 25,

    // Verify TLS certificates when calling upstream APIs
    'verify_ssl' => true,

    // Real Safaricom Daraja M-Pesa Express (STK Push) configuration
    // Populated only via environment variables or gitignored api/secrets.php
    'mpesa' => array(
        'env'              => $envOrSecret('MPESA_ENV', 'mpesa', 'env', 'production'), // 'production' or 'sandbox'
        'consumer_key'     => $envOrSecret('MPESA_CONSUMER_KEY', 'mpesa', 'consumer_key', ''),
        'consumer_secret'  => $envOrSecret('MPESA_CONSUMER_SECRET', 'mpesa', 'consumer_secret', ''),
        'shortcode'        => $envOrSecret('MPESA_SHORTCODE', 'mpesa', 'shortcode', ''),
        'party_b'          => $envOrSecret('MPESA_PARTY_B', 'mpesa', 'party_b', ''), // Till/Store number if BuyGoods, else defaults to shortcode
        'passkey'          => $envOrSecret('MPESA_PASSKEY', 'mpesa', 'passkey', ''),
        'transaction_type' => $envOrSecret('MPESA_TRANSACTION_TYPE', 'mpesa', 'transaction_type', 'CustomerPayBillOnline'), // or CustomerBuyGoodsOnline
        'account_prefix'   => $envOrSecret('MPESA_ACCOUNT_PREFIX', 'mpesa', 'account_prefix', 'AFYALISHE'),
        'callback_url'     => $envOrSecret('MPESA_CALLBACK_URL', 'mpesa', 'callback_url', 'https://afyalishewellness.co.ke/api/mpesa-callback'),
        // Optional: custom WooCommerce M-Pesa plugin trigger URL on store.afyalishewellness.co.ke
        'wc_stk_endpoint'  => $envOrSecret('MPESA_WC_STK_ENDPOINT', 'mpesa', 'wc_stk_endpoint', ''),
    ),

    // Optional WooCommerce REST API credentials (v3) used ONLY server-side so
    // Daraja payment callbacks can automatically mark orders paid/processing
    // and trigger WooCommerce -> iCoreERP webhooks/sync hooks.
    'woocommerce_rest' => array(
        'consumer_key'    => $envOrSecret('WC_CONSUMER_KEY', 'woocommerce_rest', 'consumer_key', ''),
        'consumer_secret' => $envOrSecret('WC_CONSUMER_SECRET', 'woocommerce_rest', 'consumer_secret', ''),
    ),
);
