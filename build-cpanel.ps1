<#
.SYNOPSIS
  Assembles a clean, production-ready cPanel hosting bundle (dist-cpanel/ + afyalishe-cpanel-deploy.zip)
  for /home/afyalish/public_html, excluding .git, secrets, Cloudflare-only files, and internal .docx manuals.
#>

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $root 'dist-cpanel'
$zipPath = Join-Path $root 'afyalishe-cpanel-deploy.zip'

if (Test-Path $dist) { Remove-Item -Recurse -Force $dist }
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }

New-Item -ItemType Directory -Force -Path $dist | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $dist 'api') | Out-Null

# 1. Public HTML pages & server-rendered PHP SEO/Blog endpoints
Copy-Item (Join-Path $root '*.html') $dist -Force
Copy-Item (Join-Path $root 'sitemap.php') $dist -Force
Copy-Item (Join-Path $root 'blog-post.php') $dist -Force

# 2. Apache .htaccess, robots.txt, AI discovery feeds (llms.txt), and .well-known
Copy-Item (Join-Path $root '.htaccess') $dist -Force
Copy-Item (Join-Path $root 'robots.txt') $dist -Force
Copy-Item (Join-Path $root 'llms.txt') $dist -Force
Copy-Item (Join-Path $root 'llms-full.txt') $dist -Force
Copy-Item (Join-Path $root '.well-known') (Join-Path $dist '.well-known') -Recurse -Force

# 3. PHP 7.4 API Proxy (exclude dev-only router.php)
Copy-Item (Join-Path $root 'api\index.php') (Join-Path $dist 'api\index.php') -Force
Copy-Item (Join-Path $root 'api\config.php') (Join-Path $dist 'api\config.php') -Force

# 4. Static assets (CSS, JS, vendor libs, images, revamped ads, transparent hero WebPs)
Copy-Item (Join-Path $root 'assets') (Join-Path $dist 'assets') -Recurse -Force

# Remove uncompressed scratch PNG hero cutouts from dist-cpanel (site loads crisp WebP cutouts)
Get-ChildItem -Path (Join-Path $dist 'assets\products\hero') -Filter '*-cutout.png' -ErrorAction SilentlyContinue | Remove-Item -Force

# 5. Safety verification: ensure zero sensitive/excluded files leaked into dist-cpanel
$forbidden = Get-ChildItem -Path $dist -Recurse -Force | Where-Object {
  $_.Name -match '^(\.git|\.env|\.dev\.vars|wp-config\.php|router\.php|secrets\.php|_worker\.js|_headers|_redirects)$' -or
  $_.Extension -in @('.docx', '.md')
}
if ($forbidden) {
  throw "Aborted build: forbidden file(s) found in dist-cpanel: $($forbidden.FullName -join ', ')"
}

# 6. Create clean Linux/cPanel-compatible deployment ZIP with POSIX forward-slash entry paths
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$fs = [System.IO.File]::Open($zipPath, [System.IO.FileMode]::Create)
try {
  $archive = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create, $false)
  try {
    $distPrefix = (Resolve-Path $dist).Path.TrimEnd('\') + '\'
    Get-ChildItem -Path $dist -Recurse -Force -File | ForEach-Object {
      $relPath = $_.FullName.Substring($distPrefix.Length).Replace('\', '/')
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $archive,
        $_.FullName,
        $relPath,
        [System.IO.Compression.CompressionLevel]::Optimal
      ) | Out-Null
    }
  } finally {
    $archive.Dispose()
  }
} finally {
  $fs.Dispose()
}

$fileCount = (Get-ChildItem -Path $dist -Recurse -Force -File).Count
$zipMb = [math]::Round((Get-Item $zipPath).Length / 1MB, 2)
Write-Output "[OK] Built dist-cpanel ($fileCount files) and afyalishe-cpanel-deploy.zip ($zipMb MB)"
