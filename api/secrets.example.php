<?php
/**
 * AFYALISHE WELLNESS — Server-Only Secrets Template (DO NOT COMMIT REAL KEYS)
 *
 * Copy this file on cPanel to:
 *   /home/afyalish/public_html/api/secrets.php
 * Set permissions to 0600 or 0640.
 *
 * Protected from public HTTP access by `.htaccess` (403 Forbidden) AND the
 * AFYALISHE_API_BOOT guard below. Never commit `api/secrets.php` to Git.
 */

if (!defined('AFYALISHE_API_BOOT')) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('error' => 'Forbidden'));
    exit;
}

return array(
    'site' => array(
        'base_url' => 'https://afyalishewellness.co.ke',
    ),
    'mpesa' => array(
        // 'production' (api.safaricom.co.ke) or 'sandbox' (sandbox.safaricom.co.ke)
        'env'              => 'production',
        'consumer_key'     => '',
        'consumer_secret'  => '',
        'shortcode'        => '',
        // For Till / BuyGoods, set transaction_type => 'CustomerBuyGoodsOnline' and party_b => Till Number
        // For Paybill, set transaction_type => 'CustomerPayBillOnline' and leave party_b empty
        'party_b'          => '',
        'passkey'          => '',
        'transaction_type' => 'CustomerPayBillOnline',
        'account_prefix'   => 'AFYALISHE',
        'callback_url'     => 'https://afyalishewellness.co.ke/api/mpesa-callback',
        // Optional: if using a WooCommerce M-Pesa plugin that exposes its own STK endpoint
        'wc_stk_endpoint'  => '',
    ),
    // Optional WooCommerce REST API v3 key (from store.afyalishewellness.co.ke/wp-admin ->
    // WooCommerce -> Settings -> Advanced -> REST API) so Daraja payment confirmation
    // automatically marks the WooCommerce order as 'processing' / paid and fires iCoreERP sync.
    'woocommerce_rest' => array(
        'consumer_key'    => '',
        'consumer_secret' => '',
    ),
);
