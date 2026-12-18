<?php
/**
 * AFYALISHE WELLNESS — Dynamic XML Sitemap Generator (PHP 7.4 / ea-php74)
 * Served cleanly at https://afyalishewellness.co.ke/sitemap.xml via .htaccess.
 * Combines core static pages, all 11 product pages, and live published WordPress blog posts.
 */

define('AFYALISHE_API_BOOT', true);

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=1800, stale-while-revalidate=3600');
header('X-Content-Type-Options: nosniff');

$configPath = __DIR__ . '/api/config.php';
$config = file_exists($configPath) ? require $configPath : array();
$siteBase = isset($config['site_base_url']) && $config['site_base_url'] !== ''
    ? rtrim((string) $config['site_base_url'], '/')
    : 'https://afyalishewellness.co.ke';
$wpBase = isset($config['wp_base_url']) && $config['wp_base_url'] !== ''
    ? rtrim((string) $config['wp_base_url'], '/')
    : 'https://store.afyalishewellness.co.ke';
$verifySsl = isset($config['verify_ssl']) ? (bool) $config['verify_ssl'] : true;

$today = gmdate('Y-m-d');

$urls = array(
    array('loc' => $siteBase . '/',              'lastmod' => $today, 'changefreq' => 'weekly',  'priority' => '1.0'),
    array('loc' => $siteBase . '/shop',          'lastmod' => $today, 'changefreq' => 'weekly',  'priority' => '0.95'),
    array('loc' => $siteBase . '/where-to-buy',  'lastmod' => $today, 'changefreq' => 'weekly',  'priority' => '0.90'),
    array('loc' => $siteBase . '/blog',          'lastmod' => $today, 'changefreq' => 'daily',   'priority' => '0.90'),
    array('loc' => $siteBase . '/services',      'lastmod' => $today, 'changefreq' => 'monthly', 'priority' => '0.80'),
    array('loc' => $siteBase . '/about',         'lastmod' => $today, 'changefreq' => 'monthly', 'priority' => '0.75'),
    array('loc' => $siteBase . '/contact',       'lastmod' => $today, 'changefreq' => 'monthly', 'priority' => '0.75'),
    array('loc' => $siteBase . '/privacy-terms', 'lastmod' => $today, 'changefreq' => 'yearly',  'priority' => '0.40'),
    array('loc' => $siteBase . '/sitemap',       'lastmod' => $today, 'changefreq' => 'weekly',  'priority' => '0.50'),
);

// All 11 functional food product URLs
$productSlugs = array(
    'yacon-probiotic-immune-boost',
    'yacon-probiotic-syrup-kefir',
    'chia-yoghurt',
    'chia-oil',
    'chia-seeds',
    'chia-uji',
    'hibiscus-herbal-blend',
    'hibiscus-dried-flowers',
    'hibiscus-powder',
    'granola',
    'yacon-inulin-capsules',
);

foreach ($productSlugs as $slug) {
    $urls[] = array(
        'loc'        => $siteBase . '/product?id=' . rawurlencode($slug),
        'lastmod'    => $today,
        'changefreq' => 'weekly',
        'priority'   => '0.85',
    );
}

// Fetch live published WordPress blog posts to include /blog/<slug> automatically
$wpEndpoint = $wpBase . '/wp-json/wp/v2/posts?per_page=100&_fields=slug,modified_gmt,date_gmt';
$raw = '';
if (function_exists('curl_init')) {
    $ch = curl_init($wpEndpoint);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 8);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 4);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $verifySsl);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $verifySsl ? 2 : 0);
    curl_setopt($ch, CURLOPT_HTTPHEADER, array('Accept: application/json', 'User-Agent: AfyalisheSitemapBot/1.0'));
    $resp = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($resp !== false && $httpCode >= 200 && $httpCode < 300) {
        $raw = (string) $resp;
    }
}

$seenBlogSlugs = array();
if ($raw !== '') {
    $posts = json_decode($raw, true);
    if (is_array($posts)) {
        foreach ($posts as $post) {
            if (!is_array($post) || empty($post['slug'])) {
                continue;
            }
            $slug = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $post['slug']);
            if ($slug === '' || isset($seenBlogSlugs[$slug])) {
                continue;
            }
            $seenBlogSlugs[$slug] = true;
            $modRaw = !empty($post['modified_gmt']) ? (string) $post['modified_gmt'] : (!empty($post['date_gmt']) ? (string) $post['date_gmt'] : $today);
            $lastmod = substr($modRaw, 0, 10);
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $lastmod)) {
                $lastmod = $today;
            }
            $urls[] = array(
                'loc'        => $siteBase . '/blog/' . rawurlencode($slug),
                'lastmod'    => $lastmod,
                'changefreq' => 'monthly',
                'priority'   => '0.80',
            );
        }
    }
}

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as $u) {
    echo "  <url>\n";
    echo '    <loc>' . htmlspecialchars($u['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . "</loc>\n";
    echo '    <lastmod>' . htmlspecialchars($u['lastmod'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . "</lastmod>\n";
    echo '    <changefreq>' . htmlspecialchars($u['changefreq'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . "</changefreq>\n";
    echo '    <priority>' . htmlspecialchars($u['priority'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . "</priority>\n";
    echo "  </url>\n";
}
echo "</urlset>\n";
