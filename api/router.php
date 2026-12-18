<?php
/**
 * Local Development Router for PHP Built-in Server:
 *   php -S 127.0.0.1:8792 api/router.php
 *
 * Mirrors Apache .htaccess clean extensionless URLs, dotfile blocking,
 * and /api/* routing locally. Excluded from the production dist-cpanel package.
 */

$uriPath = parse_url(isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '/', PHP_URL_PATH);
$docRoot = dirname(__DIR__);

// 1. Block sensitive files identically to .htaccess
if (preg_match('#^/(\.git|\.env|\.dev\.vars|api/config\.php|api/secrets\.php|api/secrets\.example\.php|api/router\.php|wp-config\.php)|(\.(docx|md|sql|bak|log|zip))$#i', $uriPath)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo '403 Forbidden';
    return true;
}

// 2. Route /api/* into api/index.php
if (strpos($uriPath, '/api/') === 0) {
    require $docRoot . '/api/index.php';
    return true;
}

// 2b. Dynamic XML Sitemap (/sitemap.xml -> sitemap.php)
if ($uriPath === '/sitemap.xml') {
    require $docRoot . '/sitemap.php';
    return true;
}

// 2c. Modern Server-Rendered Blog Reader (/blog/<slug> -> blog-post.php)
if (preg_match('#^/blog/([a-zA-Z0-9_-]+)/?$#', $uriPath, $m)) {
    $_GET['slug'] = $m[1];
    require $docRoot . '/blog-post.php';
    return true;
}

// 3. Vanity redirect
if (preg_match('#^/shipping-returns/?$#i', $uriPath)) {
    header('Location: /privacy-terms', true, 301);
    return true;
}

// 4. Root index
if ($uriPath === '/' || $uriPath === '') {
    header('Content-Type: text/html; charset=utf-8');
    readfile($docRoot . '/index.html');
    return true;
}

// 5. Serve existing static files directly
$candidate = realpath($docRoot . $uriPath);
if ($candidate !== false && strpos($candidate, realpath($docRoot)) === 0 && is_file($candidate)) {
    return false;
}

// 6. Extensionless clean HTML route (e.g. /shop -> /shop.html)
$trimmed = rtrim($uriPath, '/');
$htmlFile = $docRoot . $trimmed . '.html';
if (is_file($htmlFile)) {
    header('Content-Type: text/html; charset=utf-8');
    readfile($htmlFile);
    return true;
}

http_response_code(404);
header('Content-Type: text/plain; charset=utf-8');
echo '404 Not Found';
return true;
