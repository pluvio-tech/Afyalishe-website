---
name: afyalishe-seo-blog
description: "Enforces Afyalishe Wellness's 2026 Technical SEO, On-Page SEO, AI Search (GEO), KEBS-aligned wording, and Modern Blog Reader standards whenever building pages or writing/publishing blog articles."
---

# Afyalishe Wellness — 2026 SEO, GEO & Blogging Workflow

Whenever creating or editing a page on `afyalishewellness.co.ke` or drafting/publishing a blog post in `store.afyalishewellness.co.ke/wp-admin` (served natively at `/blog/<slug>` via `blog-post.php`), enforce every requirement below.

## 1. Site Architecture & Technical SEO Gates
- **Canonical URLs:** Every page must declare a self-referencing extensionless `<link rel="canonical" href="https://afyalishewellness.co.ke/...">`.
- **Dynamic Sitemap & AI Feeds:** Verify `/sitemap.xml` (`sitemap.php`), `/sitemap` (`sitemap.html`), `/llms.txt`, and `/llms-full.txt` reflect new core pages, products, or physical shops.
- **Core Web Vitals:** Use WebP/optimized JPEG images with explicit `width` and `height`, `fetchpriority="high"` on the hero LCP image, `loading="lazy"` below the fold, and `defer` on non-critical scripts.
- **Heading & Semantic HTML:** Strict `<header>`, `<nav>`, `<main>`, `<article>`, `<section>`, `<footer>`, exactly one `<h1>`, and logical `<h2>`–`<h4>` nesting without skipped levels.
- **2026 `@graph` JSON-LD:** Group `WebSite`, `Organization`, `BreadcrumbList`, and page-specific types (`Product`, `Store`, `Service`, `BlogPosting`) inside a single `@graph`. Never emit deprecated types (`HowTo`, `SpecialAnnouncement`).

## 2. On-Page & Social Meta Standards
- Unique `<title>` (**50–60 chars**, primary keyword front-loaded).
- Unique `<meta name="description">` (**140–160 chars**, intent-matched with Kenyan context).
- Complete Open Graph (`og:title`, `og:description`, `og:image` with absolute `https://` URL, `og:url`) and Twitter Card (`summary_large_image`).
- Clean, lowercase, hyphenated URL slugs containing the primary keyword.

## 3. Blogging & AI Search (GEO) Pipeline
1. **Intent & Cluster First:** Classify intent (Informational, Commercial, Transactional, Navigational) and map 1 primary keyword + 3–5 semantic keywords + 3–5 real customer FAQs.
2. **Answer-First & Passage Citability:** Open the article with a clear 2–3 sentence answer summary; open each major `<h2>` with a self-contained 130–170 word factual passage suitable for AI Overview / ChatGPT / Perplexity citation.
3. **KEBS-Safe Kenyan E-E-A-T Copy:** Use Kenyan English (`fibre`, `flavour`), first-hand Nyeri sourcing/production details, and regulatory-safe wellness claims (no unverified disease-cure claims).
4. **Internal Money-Page Conduits:** Link naturally to 2–3 relevant products (`/product?id=...`), `/shop`, and `/where-to-buy` (Nyeri Uptown, Nakuru Hyrax, Nairobi Jamia Mall Shop F33).
5. **Native Modern Rendering:** Never link blog cards externally to `store.afyalishewellness.co.ke`. All blog URLs must resolve inside `https://afyalishewellness.co.ke/blog/<slug>`.

## 4. Reference Checklist
Always consult `BLOG_SEO_CHECKLIST.md` in the repository root for the full pre-publish checklist and Phase 4 Linkable Assets roadmap.
