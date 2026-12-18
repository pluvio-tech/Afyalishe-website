<?php
/**
 * AFYALISHE WELLNESS — Modern Server-Rendered Blog Reading Page (PHP 7.4 / ea-php74)
 *
 * Routed cleanly at https://afyalishewellness.co.ke/blog/<slug> via .htaccess.
 * Fetches live WordPress article content server-side from store.afyalishewellness.co.ke
 * so readers stay 100% inside the modern Afyalishe design AND search engines / AI crawlers
 * receive full server-rendered <title>, meta description, canonical, OG/Twitter tags,
 * and 2026 nested @graph JSON-LD (BlogPosting + BreadcrumbList + Organization).
 */

define('AFYALISHE_API_BOOT', true);

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: public, max-age=300, stale-while-revalidate=600');

$configPath = __DIR__ . '/api/config.php';
$config = file_exists($configPath) ? require $configPath : array();
$wpBase = isset($config['wp_base_url']) && $config['wp_base_url'] !== ''
    ? rtrim((string) $config['wp_base_url'], '/')
    : 'https://store.afyalishewellness.co.ke';
$siteBase = isset($config['site_base_url']) && $config['site_base_url'] !== ''
    ? rtrim((string) $config['site_base_url'], '/')
    : 'https://afyalishewellness.co.ke';
$verifySsl = isset($config['verify_ssl']) ? (bool) $config['verify_ssl'] : true;

$rawSlug = isset($_GET['slug']) ? (string) $_GET['slug'] : '';
$slug = preg_replace('/[^a-zA-Z0-9_-]/', '', trim($rawSlug));

if ($slug === '') {
    header('Location: /blog', true, 302);
    exit;
}

/**
 * Helper: clean HTTP GET JSON via cURL (PHP 7.4 safe).
 */
function afyalishe_wp_get_json($url, $verifySsl = true)
{
    if (!function_exists('curl_init')) {
        return null;
    }
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 5);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_MAXREDIRS, 3);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $verifySsl);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $verifySsl ? 2 : 0);
    curl_setopt($ch, CURLOPT_HTTPHEADER, array(
        'Accept: application/json',
        'User-Agent: AfyalisheBlogReader/1.0'
    ));
    $resp = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($resp === false || $code < 200 || $code >= 300) {
        return null;
    }
    $decoded = json_decode((string) $resp, true);
    return is_array($decoded) ? $decoded : null;
}

function afyalishe_plain_text($html)
{
    $decoded = html_entity_decode(strip_tags((string) $html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $collapsed = preg_replace('/\s+/', ' ', $decoded);
    return trim((string) $collapsed);
}

function afyalishe_trim_chars($text, $limit = 158)
{
    $text = trim((string) $text);
    if (function_exists('mb_strlen')) {
        if (mb_strlen($text, 'UTF-8') <= $limit) {
            return $text;
        }
        return rtrim(mb_substr($text, 0, $limit - 1, 'UTF-8'), " ,.;:-") . '…';
    }
    if (strlen($text) <= $limit) {
        return $text;
    }
    return rtrim(substr($text, 0, $limit - 1), " ,.;:-") . '...';
}

function afyalishe_pick_fallback_image($title)
{
    $t = strtolower((string) $title);
    if (strpos($t, 'yacon') !== false || strpos($t, 'probiotic') !== false || strpos($t, 'kefir') !== false || strpos($t, 'gut') !== false) {
        return '/assets/products/ads/yacon-probiotic-immune-boost-ad.jpg';
    }
    if (strpos($t, 'hibiscus') !== false || strpos($t, 'tea') !== false || strpos($t, 'roselle') !== false) {
        return '/assets/products/ads/hibiscus-herbal-blend-ad.jpg';
    }
    if (strpos($t, 'granola') !== false || strpos($t, 'snack') !== false) {
        return '/assets/products/ads/granola-ad.jpg';
    }
    if (strpos($t, 'uji') !== false || strpos($t, 'porridge') !== false) {
        return '/assets/products/ads/chia-uji-ad.jpg';
    }
    if (strpos($t, 'yoghurt') !== false || strpos($t, 'yogurt') !== false) {
        return '/assets/products/ads/chia-yoghurt-ad.jpg';
    }
    return '/assets/products/ads/chia-oil-ad.jpg';
}

/**
 * Sanitize WordPress HTML and inject clean section IDs for the Table of Contents.
 */
function afyalishe_clean_wp_content($html, &$tocItems)
{
    $tocItems = array();
    $clean = (string) $html;

    // Remove dangerous or layout-breaking legacy tags
    $clean = preg_replace('/<(script|style|iframe|object|embed|form)[^>]*>.*?<\/\1>/is', '', $clean);
    $clean = preg_replace('/\son[a-z]+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $clean);
    // Strip legacy PageLayer/PopularFX inline styles so Afyalishe modern typography applies cleanly
    $clean = preg_replace('/\sstyle\s*=\s*("[^"]*"|\'[^\']*\')/i', '', $clean);
    // Upgrade http:// store images to https://
    $clean = str_replace('http://afyalishewellness.co.ke/', 'https://store.afyalishewellness.co.ke/', $clean);
    $clean = str_replace('http://store.afyalishewellness.co.ke/', 'https://store.afyalishewellness.co.ke/', $clean);
    // Ensure body images lazy-load cleanly
    $clean = preg_replace('/<img(?![^>]*loading=)/i', '<img loading="lazy"', $clean);

    // Inject clean IDs on H2/H3 for Table of Contents
    $counter = 0;
    $clean = preg_replace_callback('/<(h[23])([^>]*)>(.*?)<\/\1>/is', function ($m) use (&$tocItems, &$counter) {
        $tag = strtolower($m[1]);
        $attrs = $m[2];
        $inner = $m[3];
        $label = afyalishe_plain_text($inner);
        if ($label === '') {
            return $m[0];
        }
        $counter++;
        $id = 'section-' . $counter;
        $tocItems[] = array(
            'level' => $tag,
            'id'    => $id,
            'label' => $label,
        );
        $attrsNoId = preg_replace('/\sid\s*=\s*("[^"]*"|\'[^\']*\')/i', '', $attrs);
        return '<' . $tag . $attrsNoId . ' id="' . $id . '">' . $inner . '</' . $tag . '>';
    }, $clean);

    return $clean;
}

/**
 * Contextually recommend 2 Afyalishe products matched to the article's topic.
 */
function afyalishe_related_products($title, $plainBody)
{
    $catalog = array(
        'yacon-probiotic-immune-boost' => array(
            'id' => 'yacon-probiotic-immune-boost',
            'name' => 'Yacon Herbal Probiotic Immune Boost',
            'price' => 'From KES 450',
            'image' => '/assets/products/ads/yacon-probiotic-immune-boost-ad.jpg',
        ),
        'yacon-inulin-capsules' => array(
            'id' => 'yacon-inulin-capsules',
            'name' => 'Yacon Inulin Capsules',
            'price' => 'KES 1,200',
            'image' => '/assets/products/ads/yacon-inulin-capsules-ad.jpg',
        ),
        'chia-oil' => array(
            'id' => 'chia-oil',
            'name' => 'Cold-Pressed Virgin Chia Oil',
            'price' => 'From KES 850',
            'image' => '/assets/products/ads/chia-oil-ad.jpg',
        ),
        'chia-seeds' => array(
            'id' => 'chia-seeds',
            'name' => 'Kenyan Chia Seeds',
            'price' => 'From KES 300',
            'image' => '/assets/products/ads/chia-seeds-ad.jpg',
        ),
        'chia-yoghurt' => array(
            'id' => 'chia-yoghurt',
            'name' => 'Probiotic Chia Yoghurt',
            'price' => 'From KES 380',
            'image' => '/assets/products/ads/chia-yoghurt-ad.jpg',
        ),
        'hibiscus-herbal-blend' => array(
            'id' => 'hibiscus-herbal-blend',
            'name' => 'Afyalishe Herbal Blend',
            'price' => 'KES 450',
            'image' => '/assets/products/ads/hibiscus-herbal-blend-ad.jpg',
        ),
        'granola' => array(
            'id' => 'granola',
            'name' => 'Afyalishe Granola',
            'price' => 'From KES 500',
            'image' => '/assets/products/ads/granola-ad.jpg',
        ),
    );

    $hay = strtolower($title . ' ' . substr($plainBody, 0, 1200));
    if (strpos($hay, 'hibiscus') !== false || strpos($hay, 'roselle') !== false || strpos($hay, 'tea') !== false) {
        return array($catalog['hibiscus-herbal-blend'], $catalog['chia-oil']);
    }
    if (strpos($hay, 'yacon') !== false || strpos($hay, 'probiotic') !== false || strpos($hay, 'gut') !== false || strpos($hay, 'kefir') !== false || strpos($hay, 'inulin') !== false) {
        return array($catalog['yacon-probiotic-immune-boost'], $catalog['yacon-inulin-capsules']);
    }
    if (strpos($hay, 'granola') !== false || strpos($hay, 'breakfast') !== false || strpos($hay, 'snack') !== false) {
        return array($catalog['granola'], $catalog['chia-yoghurt']);
    }
    return array($catalog['chia-oil'], $catalog['chia-seeds']);
}

// Fetch target post from WordPress REST API
$postsResp = afyalishe_wp_get_json($wpBase . '/wp-json/wp/v2/posts?slug=' . rawurlencode($slug) . '&_embed', $verifySsl);
$post = (is_array($postsResp) && isset($postsResp[0]) && is_array($postsResp[0])) ? $postsResp[0] : null;

$isNotFound = false;
if (!$post) {
    http_response_code(404);
    $isNotFound = true;
}

// Extract fields cleanly
$title = 'Article Not Found';
$excerpt = 'Explore evidence-based Kenyan functional nutrition guides from Afyalishe Wellness.';
$contentHtml = '';
$plainBody = '';
$categoryName = 'Functional Nutrition';
$authorName = 'Afyalishe Wellness Nutrition Team';
$authorInitials = 'AW';
$dateIso = gmdate('c');
$modIso = gmdate('c');
$dateHuman = gmdate('F j, Y');
$readTime = '3 min read';
$wordCount = 0;
$coverImg = '/assets/products/ads/chia-oil-ad.jpg';
$canonicalUrl = $siteBase . '/blog/' . rawurlencode($slug);
$tocItems = array();

if ($post) {
    $title = afyalishe_plain_text(isset($post['title']['rendered']) ? $post['title']['rendered'] : 'Afyalishe Wellness Guide');
    $rawContent = isset($post['content']['rendered']) ? (string) $post['content']['rendered'] : '';
    $plainBody = afyalishe_plain_text($rawContent);
    $rawExcerpt = afyalishe_plain_text(isset($post['excerpt']['rendered']) ? $post['excerpt']['rendered'] : '');
    $excerpt = $rawExcerpt !== '' ? afyalishe_trim_chars($rawExcerpt, 158) : afyalishe_trim_chars($plainBody, 158);
    $contentHtml = afyalishe_clean_wp_content($rawContent, $tocItems);

    $words = preg_split('/\s+/', $plainBody, -1, PREG_SPLIT_NO_EMPTY);
    $wordCount = is_array($words) ? count($words) : 0;
    $readTime = max(2, (int) ceil($wordCount / 220)) . ' min read';

    if (!empty($post['date_gmt'])) {
        $ts = strtotime((string) $post['date_gmt'] . ' UTC');
        if ($ts !== false) {
            $dateIso = gmdate('c', $ts);
            $dateHuman = gmdate('F j, Y', $ts);
        }
    }
    if (!empty($post['modified_gmt'])) {
        $tsMod = strtotime((string) $post['modified_gmt'] . ' UTC');
        if ($tsMod !== false) {
            $modIso = gmdate('c', $tsMod);
        }
    } else {
        $modIso = $dateIso;
    }

    if (!empty($post['_embedded']['wp:term'][0][0]['name'])) {
        $wpCat = afyalishe_plain_text($post['_embedded']['wp:term'][0][0]['name']);
        if ($wpCat !== '' && strtolower($wpCat) !== 'uncategorized') {
            $categoryName = $wpCat;
        }
    }
    if (!empty($post['_embedded']['author'][0]['name'])) {
        $wpAuthor = afyalishe_plain_text($post['_embedded']['author'][0]['name']);
        // Strip accidental phone numbers/digits from WordPress display names
        $wpAuthor = trim((string) preg_replace('/\b\d{6,}\b/', '', $wpAuthor));
        $wpAuthor = trim((string) preg_replace('/\s+/', ' ', $wpAuthor));
        if ($wpAuthor !== '' && strtolower($wpAuthor) !== 'admin') {
            $authorName = $wpAuthor . ' · Afyalishe Editorial';
        }
    }
    $cleanNameParts = preg_split('/\s+/', trim((string) preg_replace('/[^a-zA-Z\s]/', '', $authorName)), -1, PREG_SPLIT_NO_EMPTY);
    if (is_array($cleanNameParts) && count($cleanNameParts) >= 2) {
        $authorInitials = strtoupper(substr($cleanNameParts[0], 0, 1) . substr($cleanNameParts[1], 0, 1));
    } elseif (is_array($cleanNameParts) && count($cleanNameParts) === 1) {
        $authorInitials = strtoupper(substr($cleanNameParts[0], 0, 2));
    }

    $wpMedia = isset($post['_embedded']['wp:featuredmedia'][0]['source_url'])
        ? (string) $post['_embedded']['wp:featuredmedia'][0]['source_url']
        : '';
    if ($wpMedia !== '' && preg_match('/^https?:\/\//i', $wpMedia)) {
        $coverImg = preg_replace('/^http:\/\//i', 'https://', $wpMedia);
    } else {
        $coverImg = afyalishe_pick_fallback_image($title);
    }
}

$ogImageAbs = (strpos($coverImg, 'http') === 0) ? $coverImg : ($siteBase . $coverImg);
$metaTitle = afyalishe_trim_chars($title, 48) . ' | Afyalishe';
$recommendedProducts = afyalishe_related_products($title, $plainBody);

// Fetch up to 4 recent posts for Related Articles
$recentResp = afyalishe_wp_get_json($wpBase . '/wp-json/wp/v2/posts?per_page=4&_embed', $verifySsl);
$relatedPosts = array();
if (is_array($recentResp)) {
    foreach ($recentResp as $rp) {
        if (!is_array($rp) || empty($rp['slug']) || (string) $rp['slug'] === $slug) {
            continue;
        }
        $rpTitle = afyalishe_plain_text(isset($rp['title']['rendered']) ? $rp['title']['rendered'] : '');
        $rpExcerpt = afyalishe_trim_chars(afyalishe_plain_text(isset($rp['excerpt']['rendered']) ? $rp['excerpt']['rendered'] : ''), 120);
        $rpMedia = isset($rp['_embedded']['wp:featuredmedia'][0]['source_url']) ? (string) $rp['_embedded']['wp:featuredmedia'][0]['source_url'] : '';
        $rpImg = ($rpMedia !== '' && preg_match('/^https?:\/\//i', $rpMedia))
            ? preg_replace('/^http:\/\//i', 'https://', $rpMedia)
            : afyalishe_pick_fallback_image($rpTitle);
        $rawRpCat = !empty($rp['_embedded']['wp:term'][0][0]['name']) ? afyalishe_plain_text($rp['_embedded']['wp:term'][0][0]['name']) : '';
        $rpCat = ($rawRpCat !== '' && strtolower($rawRpCat) !== 'uncategorized') ? $rawRpCat : 'Functional Nutrition';
        $rpDateTs = !empty($rp['date_gmt']) ? strtotime((string) $rp['date_gmt'] . ' UTC') : false;
        $relatedPosts[] = array(
            'slug'     => preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $rp['slug']),
            'title'    => $rpTitle,
            'excerpt'  => $rpExcerpt,
            'image'    => $rpImg,
            'category' => $rpCat,
            'date'     => $rpDateTs ? gmdate('M j, Y', $rpDateTs) : '',
        );
        if (count($relatedPosts) >= 3) {
            break;
        }
    }
}

// 2026 Unified @graph JSON-LD (BlogPosting + BreadcrumbList + Organization + WebSite)
$schemaGraph = array(
    '@context' => 'https://schema.org',
    '@graph'   => array(
        array(
            '@type' => 'WebSite',
            '@id'   => $siteBase . '/#website',
            'url'   => $siteBase . '/',
            'name'  => 'Afyalishe Wellness',
            'publisher' => array('@id' => $siteBase . '/#organization'),
        ),
        array(
            '@type' => 'Organization',
            '@id'   => $siteBase . '/#organization',
            'name'  => 'AFYALISHE WELLNESS LIMITED',
            'url'   => $siteBase . '/',
            'logo'  => array(
                '@type' => 'ImageObject',
                'url'   => $siteBase . '/assets/images/logo.png',
            ),
            'telephone' => '+254759561657',
            'email'     => 'info@afyalishewellness.co.ke',
        ),
        array(
            '@type' => 'BreadcrumbList',
            '@id'   => $canonicalUrl . '#breadcrumbs',
            'itemListElement' => array(
                array('@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => $siteBase . '/'),
                array('@type' => 'ListItem', 'position' => 2, 'name' => 'Blog', 'item' => $siteBase . '/blog'),
                array('@type' => 'ListItem', 'position' => 3, 'name' => $title, 'item' => $canonicalUrl),
            ),
        ),
    ),
);

if (!$isNotFound) {
    $schemaGraph['@graph'][] = array(
        '@type'            => 'BlogPosting',
        '@id'              => $canonicalUrl . '#article',
        'isPartOf'         => array('@id' => $siteBase . '/#website'),
        'mainEntityOfPage' => array('@type' => 'WebPage', '@id' => $canonicalUrl),
        'headline'         => $title,
        'description'      => $excerpt,
        'image'            => array($ogImageAbs),
        'datePublished'    => $dateIso,
        'dateModified'     => $modIso,
        'wordCount'        => $wordCount,
        'articleSection'   => $categoryName,
        'inLanguage'       => 'en-KE',
        'author'           => array(
            '@type' => 'Organization',
            'name'  => $authorName,
            'url'   => $siteBase . '/about',
        ),
        'publisher'        => array('@id' => $siteBase . '/#organization'),
    );
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?php echo htmlspecialchars($metaTitle, ENT_QUOTES, 'UTF-8'); ?></title>
  <meta name="description" content="<?php echo htmlspecialchars($excerpt, ENT_QUOTES, 'UTF-8'); ?>">
  <meta name="robots" content="<?php echo $isNotFound ? 'noindex, follow' : 'index, follow, max-image-preview:large'; ?>">
  <link rel="canonical" href="<?php echo htmlspecialchars($canonicalUrl, ENT_QUOTES, 'UTF-8'); ?>">

  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Afyalishe Wellness">
  <meta property="og:url" content="<?php echo htmlspecialchars($canonicalUrl, ENT_QUOTES, 'UTF-8'); ?>">
  <meta property="og:title" content="<?php echo htmlspecialchars($title, ENT_QUOTES, 'UTF-8'); ?>">
  <meta property="og:description" content="<?php echo htmlspecialchars($excerpt, ENT_QUOTES, 'UTF-8'); ?>">
  <meta property="og:image" content="<?php echo htmlspecialchars($ogImageAbs, ENT_QUOTES, 'UTF-8'); ?>">
  <meta property="article:published_time" content="<?php echo htmlspecialchars($dateIso, ENT_QUOTES, 'UTF-8'); ?>">
  <meta property="article:modified_time" content="<?php echo htmlspecialchars($modIso, ENT_QUOTES, 'UTF-8'); ?>">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="<?php echo htmlspecialchars($title, ENT_QUOTES, 'UTF-8'); ?>">
  <meta name="twitter:description" content="<?php echo htmlspecialchars($excerpt, ENT_QUOTES, 'UTF-8'); ?>">
  <meta name="twitter:image" content="<?php echo htmlspecialchars($ogImageAbs, ENT_QUOTES, 'UTF-8'); ?>">

  <script type="application/ld+json">
<?php echo json_encode($schemaGraph, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT); ?>
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=League+Spartan:wght@600;700;800&family=Lora:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet">

  <link rel="stylesheet" href="/assets/css/variables.css">
  <link rel="stylesheet" href="/assets/css/base.css">
  <link rel="stylesheet" href="/assets/css/components.css?v=3">
  <link rel="stylesheet" href="/assets/css/pages.css?v=3">
  <link rel="stylesheet" href="/assets/css/blog-reader.css?v=2">
  <link rel="stylesheet" href="/assets/css/chatbot-widget.css?v=1">
</head>
<body>

  <div class="reading-progress-track" aria-hidden="true">
    <div class="reading-progress-bar" id="reading-progress-bar"></div>
  </div>

  <!-- Sticky Header -->
  <header class="site-header">
    <div class="container header-container">
      <a href="/" class="header-logo" aria-label="Afyalishe Wellness Home">
        <img src="/assets/images/logo.png" alt="Afyalishe Wellness" width="140" height="48">
      </a>
      <nav class="nav-desktop" aria-label="Main Navigation">
        <a href="/" class="nav-link">Home</a>
        <a href="/shop" class="nav-link">Shop</a>
        <a href="/about" class="nav-link">About</a>
        <a href="/where-to-buy" class="nav-link">Where to Buy</a>
        <a href="/services" class="nav-link">Services</a>
        <a href="/blog" class="nav-link active">Blog</a>
        <a href="/contact" class="nav-link">Contact</a>
      </nav>
      <div class="header-actions">
        <button class="icon-btn btn-open-search" aria-label="Search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></button>
        <button class="icon-btn icon-btn-cart btn-open-cart" aria-label="Cart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg><span class="cart-count-badge" style="display: none;">0</span></button>
        <button class="hamburger-btn" aria-label="Menu"><span></span><span></span><span></span></button>
      </div>
    </div>
  </header>

  <main class="article-shell">
    <div class="container">
      <nav class="article-breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span class="sep">/</span>
        <a href="/blog">Journal</a>
        <span class="sep">/</span>
        <span><?php echo htmlspecialchars($categoryName, ENT_QUOTES, 'UTF-8'); ?></span>
      </nav>

      <?php if ($isNotFound): ?>
        <section class="article-prose" style="max-width: 720px; text-align: center; margin: 24px auto;">
          <h1 style="font-size: 32px; margin-bottom: 12px;">Article Not Found</h1>
          <p>We couldn&rsquo;t find the journal article you requested. Browse our latest Kenyan functional nutrition guides or explore our 11 natural products below.</p>
          <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 20px;">
            <a href="/blog" class="btn btn-primary">Back to All Articles</a>
            <a href="/shop" class="btn btn-secondary">Shop Functional Foods</a>
          </div>
        </section>
      <?php else: ?>
        <article itemscope itemtype="https://schema.org/BlogPosting">
          <header class="article-header">
            <div class="article-meta-top">
              <span class="category-label"><?php echo htmlspecialchars($categoryName, ENT_QUOTES, 'UTF-8'); ?></span>
              <time class="article-meta-item" datetime="<?php echo htmlspecialchars($dateIso, ENT_QUOTES, 'UTF-8'); ?>"><?php echo htmlspecialchars($dateHuman, ENT_QUOTES, 'UTF-8'); ?></time>
              <span class="article-meta-item">&middot; <?php echo htmlspecialchars($readTime, ENT_QUOTES, 'UTF-8'); ?></span>
            </div>

            <h1 class="article-title" itemprop="headline"><?php echo htmlspecialchars($title, ENT_QUOTES, 'UTF-8'); ?></h1>
            <p class="article-lead" itemprop="description"><?php echo htmlspecialchars($excerpt, ENT_QUOTES, 'UTF-8'); ?></p>

            <div class="article-author-bar">
              <div class="author-identity">
                <div class="author-avatar" aria-hidden="true"><?php echo htmlspecialchars($authorInitials, ENT_QUOTES, 'UTF-8'); ?></div>
                <div>
                  <div class="author-name" itemprop="author"><?php echo htmlspecialchars($authorName, ENT_QUOTES, 'UTF-8'); ?></div>
                  <div class="author-creds">Afyalishe Wellness Ltd &middot; Nyeri, Kenya</div>
                </div>
              </div>
              <div class="article-share-actions">
                <a class="share-btn" href="https://wa.me/?text=<?php echo rawurlencode($title . ' — ' . $canonicalUrl); ?>" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
                <button type="button" class="share-btn" id="copy-article-link-btn" data-url="<?php echo htmlspecialchars($canonicalUrl, ENT_QUOTES, 'UTF-8'); ?>">Copy Link</button>
              </div>
            </div>
          </header>

          <figure class="article-cover">
            <img src="<?php echo htmlspecialchars($coverImg, ENT_QUOTES, 'UTF-8'); ?>" alt="<?php echo htmlspecialchars($title, ENT_QUOTES, 'UTF-8'); ?>" fetchpriority="high">
          </figure>

          <div class="article-layout">
            <div class="article-prose" itemprop="articleBody">
              <?php echo $contentHtml; ?>
            </div>

            <aside class="article-sidebar" aria-label="Article tools and related products">
              <?php if (count($tocItems) > 0): ?>
                <div class="sidebar-card">
                  <div class="sidebar-card-title">In This Article</div>
                  <ul class="toc-list">
                    <?php foreach ($tocItems as $item): ?>
                      <li class="toc-<?php echo htmlspecialchars($item['level'], ENT_QUOTES, 'UTF-8'); ?>">
                        <a href="#<?php echo htmlspecialchars($item['id'], ENT_QUOTES, 'UTF-8'); ?>"><?php echo htmlspecialchars($item['label'], ENT_QUOTES, 'UTF-8'); ?></a>
                      </li>
                    <?php endforeach; ?>
                  </ul>
                </div>
              <?php endif; ?>

              <div class="sidebar-card">
                <div class="sidebar-card-title">Recommended Functional Foods</div>
                <div class="sidebar-products">
                  <?php foreach ($recommendedProducts as $prod): ?>
                    <div class="sidebar-product-item">
                      <a href="/product?id=<?php echo rawurlencode($prod['id']); ?>" class="sidebar-product-thumb">
                        <img src="<?php echo htmlspecialchars($prod['image'], ENT_QUOTES, 'UTF-8'); ?>" alt="<?php echo htmlspecialchars($prod['name'], ENT_QUOTES, 'UTF-8'); ?>" width="64" height="64" loading="lazy">
                      </a>
                      <div>
                        <a href="/product?id=<?php echo rawurlencode($prod['id']); ?>" class="sidebar-product-name"><?php echo htmlspecialchars($prod['name'], ENT_QUOTES, 'UTF-8'); ?></a>
                        <div class="sidebar-product-price"><?php echo htmlspecialchars($prod['price'], ENT_QUOTES, 'UTF-8'); ?></div>
                        <a href="/product?id=<?php echo rawurlencode($prod['id']); ?>" class="btn btn-secondary btn-sm" style="padding: 5px 10px; font-size: 12px;">View Product</a>
                      </div>
                    </div>
                  <?php endforeach; ?>
                </div>
                <a href="/shop" class="btn btn-primary btn-full btn-sm" style="margin-top: 14px;">Shop All 11 Products</a>
              </div>

              <div class="sidebar-card sidebar-cta-box">
                <div class="sidebar-card-title">Ask Our Nutrition Team</div>
                <p>Need help choosing between Yacon Probiotics, Cold-Pressed Chia Oil, or Hibiscus blends? Chat with our Nyeri wellness team directly.</p>
                <a href="https://wa.me/254759561657?text=<?php echo rawurlencode('Hello Afyalishe Wellness, I just read "' . $title . '" and would like guidance.'); ?>" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full btn-sm">WhatsApp Nutritionist</a>
              </div>
            </aside>
          </div>
        </article>
      <?php endif; ?>

      <?php if (count($relatedPosts) > 0): ?>
        <section class="related-section" aria-labelledby="related-heading">
          <div class="related-head">
            <h2 id="related-heading">More From the Functional Nutrition Journal</h2>
            <a href="/blog" class="btn btn-secondary btn-sm">View All Articles</a>
          </div>
          <div class="grid grid-3">
            <?php foreach ($relatedPosts as $rp): ?>
              <article class="stockist-item-card" style="padding: 20px; cursor: default;">
                <a href="/blog/<?php echo rawurlencode($rp['slug']); ?>" style="display: block; border-radius: 10px; overflow: hidden; margin-bottom: 14px; background: #1B2418;">
                  <img src="<?php echo htmlspecialchars($rp['image'], ENT_QUOTES, 'UTF-8'); ?>" alt="<?php echo htmlspecialchars($rp['title'], ENT_QUOTES, 'UTF-8'); ?>" width="400" height="225" loading="lazy" style="height: 180px; width: 100%; object-fit: cover; display: block;">
                </a>
                <div style="margin-bottom: 8px;">
                  <span class="category-label"><?php echo htmlspecialchars($rp['category'], ENT_QUOTES, 'UTF-8'); ?></span>
                </div>
                <h3 style="font-size: 17px; line-height: 1.35; margin-bottom: 8px;">
                  <a href="/blog/<?php echo rawurlencode($rp['slug']); ?>" style="color: inherit; text-decoration: none;"><?php echo htmlspecialchars($rp['title'], ENT_QUOTES, 'UTF-8'); ?></a>
                </h3>
                <p style="font-size: 13.5px; color: var(--color-text-secondary); line-height: 1.55; margin-bottom: 16px; flex-grow: 1;"><?php echo htmlspecialchars($rp['excerpt'], ENT_QUOTES, 'UTF-8'); ?></p>
                <div style="margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                  <span style="font-size: 12px; color: var(--color-text-tertiary);"><?php echo htmlspecialchars($rp['date'], ENT_QUOTES, 'UTF-8'); ?></span>
                  <a href="/blog/<?php echo rawurlencode($rp['slug']); ?>" class="btn btn-secondary btn-sm">Read Article</a>
                </div>
              </article>
            <?php endforeach; ?>
          </div>
        </section>
      <?php endif; ?>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-bottom" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
      <div>&copy; 2026 AFYALISHE WELLNESS LTD. Nyeri, Kenya. Food as medicine.</div>
      <div style="display: flex; gap: 12px; font-size: 13px;">
        <a href="/shop" style="color: rgba(255,255,255,0.85);">Products</a>
        <span>&bull;</span>
        <a href="/where-to-buy" style="color: rgba(255,255,255,0.85);">Stockists</a>
        <span>&bull;</span>
        <a href="/blog" style="color: rgba(255,255,255,0.85);">Blog</a>
        <span>&bull;</span>
        <a href="/sitemap" style="color: rgba(255,255,255,0.85);">Sitemap</a>
      </div>
    </div>
  </footer>

  <div class="floating-whatsapp">
    <a href="https://wa.me/254759561657" target="_blank" class="floating-whatsapp-btn" aria-label="WhatsApp" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
      </svg>
    </a>
  </div>

  <div class="cart-overlay"></div>
  <aside class="cart-drawer-panel" aria-label="Cart">
    <div class="cart-drawer-head">
      <h3>Inquiry Bag</h3>
      <button class="cart-stepper-btn cart-close-btn">&times;</button>
    </div>
    <div class="cart-items-list" id="cart-drawer-items"></div>
    <div class="cart-drawer-foot">
      <button class="btn btn-whatsapp-action btn-full" id="drawer-whatsapp-btn">Send Bag via WhatsApp</button>
      <a href="/checkout" class="btn btn-primary btn-full">Proceed to Checkout</a>
    </div>
  </aside>

  <script>
    (function () {
      var bar = document.getElementById('reading-progress-bar');
      if (bar) {
        var onScroll = function () {
          var doc = document.documentElement;
          var total = Math.max(1, doc.scrollHeight - doc.clientHeight);
          var pct = Math.min(100, Math.max(0, (window.scrollY / total) * 100));
          bar.style.width = pct.toFixed(1) + '%';
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
      }
      var copyBtn = document.getElementById('copy-article-link-btn');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          var url = copyBtn.getAttribute('data-url') || window.location.href;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () {
              copyBtn.textContent = 'Link Copied';
              setTimeout(function () { copyBtn.textContent = 'Copy Link'; }, 2000);
            });
          }
        });
      }
    })();
  </script>
  <script src="/assets/js/wc-client.js?v=3" defer></script>
  <script src="/assets/js/store.js?v=7" defer></script>
  <script src="/assets/js/ui.js?v=3" defer></script>
  <script src="/assets/js/main.js?v=7" defer></script>
  <script src="/assets/js/chatbot-widget.js?v=1" defer></script>
</body>
</html>
