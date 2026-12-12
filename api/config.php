<?php
/**
 * AFYALISHE WELLNESS — cPanel Headless Backend Configuration (PHP 7.4+)
 *
 * Protected from direct public web access both via `.htaccess` AND the
 * AFYALISHE_API_BOOT constant guard below.
 *
 * CUTOVER INSTRUCTION:
 * - During pre-cutover testing: keep 'https://afyalishewellness.co.ke'
 * - Once WordPress + WooCommerce is cloned to store.afyalishewellness.co.ke:
 *   change WP_BASE_URL below to 'https://store.afyalishewellness.co.ke'
 */

if (!defined('AFYALISHE_API_BOOT')) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('error' => 'Forbidden'));
    exit;
}

$envWpBase = getenv('WP_BASE_URL');
$defaultWpBase = 'https://store.afyalishewellness.co.ke';

return array(
    // Production WordPress + WooCommerce backend subdomain on cPanel
    'wp_base_url' => ($envWpBase !== false && trim($envWpBase) !== '')
        ? rtrim(trim($envWpBase), '/')
        : $defaultWpBase,

    // Timeout (seconds) for upstream WordPress / WooCommerce API requests
    'upstream_timeout' => 20,

    // Verify TLS certificates when calling upstream WordPress/WooCommerce
    'verify_ssl' => true,
);
