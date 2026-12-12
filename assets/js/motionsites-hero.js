/**
 * AFYALISHE WELLNESS — MOTIONSITES CINEMATIC HERO & INTERACTIVE ENGINE
 * Adapted from MotionSites Smoothie Slider (measured 970ms wipe + 5-layer parallax)
 * + scroll-triggered word highlight + delegated spotlight card glow.
 */

(function () {
  'use strict';

  const WIPE_MS = 970;
  const AUTOPLAY_MS = 5600;
  const INTERACTION_PAUSE_MS = 7000;

  // Measured non-linear coverage curve from Smoothie Slider reference
  const COVER_TABLE = [
    [0.0, 0.0],
    [0.031, 0.006],
    [0.134, 0.012],
    [0.206, 0.023],
    [0.278, 0.047],
    [0.34, 0.07],
    [0.412, 0.105],
    [0.485, 0.158],
    [0.546, 0.246],
    [0.583, 0.55],
    [0.62, 0.825],
    [0.69, 0.9],
    [0.79, 0.94],
    [0.85, 0.956],
    [0.93, 0.975],
    [1.0, 1.0]
  ];

  // Parallax incoming travel multipliers across the 5 layers
  const LAYER_FACTORS = {
    word: 0.4,
    shadow: 0.3,
    bottle: 0.15,
    botanical: 0.55,
    corner: 0.75
  };

  const SLIDE_META = {
    chia: {
      index: '01 / 05 · Food as medicine',
      title: 'Chia Oil',
      sub: '100 ml · 60 ml · 30 ml — Consume one tablespoon daily',
      href: 'product.html?id=chia-oil',
      cta: 'Shop Chia Oil',
      bg: '#527D3B'
    },
    yoghurt: {
      index: '02 / 05 · Food as medicine',
      title: 'Chia Yoghurt Trio',
      sub: 'Mango · Vanilla · Strawberry · Natural — Probiotic + Omega-3',
      href: 'product.html?id=chia-yoghurt',
      cta: 'Shop Yoghurt',
      bg: '#C07C28'
    },
    yacon: {
      index: '03 / 05 · Food as medicine',
      title: 'Yacon Probiotic Boost',
      sub: '250 ml · 500 ml — Living fermented yacon prebiotic FOS',
      href: 'product.html?id=yacon-probiotic-immune-boost',
      cta: 'Shop Yacon',
      bg: '#8C4B1F'
    },
    hibiscus: {
      index: '04 / 05 · Food as medicine',
      title: 'Hibiscus Herbal Blend',
      sub: '50 g (25 teabags) — Caffeine-free roselle, rosemary & lemongrass',
      href: 'product.html?id=hibiscus-herbal-blend',
      cta: 'Shop Hibiscus',
      bg: '#A62C54'
    },
    granola: {
      index: '05 / 05 · Food as medicine',
      title: 'Artisan Granola',
      sub: '100 g · 200 g · 400 g — Plantain, pepitas & groundnuts',
      href: 'product.html?id=granola',
      cta: 'Shop Granola',
      bg: '#8A5C27'
    }
  };

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function sampleCover(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    for (let i = 0; i < COVER_TABLE.length - 1; i += 1) {
      const [t0, c0] = COVER_TABLE[i];
      const [t1, c1] = COVER_TABLE[i + 1];
      if (t >= t0 && t <= t1) {
        const k = (t - t0) / (t1 - t0 || 1);
        const smooth = k * k * (3 - 2 * k);
        return c0 + (c1 - c0) * smooth;
      }
    }
    return 1;
  }

  function easeOutQuad(x) {
    const c = Math.max(0, Math.min(1, x));
    return 1 - (1 - c) * (1 - c);
  }

  function initHeroSlider() {
    const hero = document.getElementById('ms-hero');
    if (!hero) return;

    const slides = Array.from(hero.querySelectorAll('.ms-slide'));
    const tabs = Array.from(hero.querySelectorAll('.ms-tab'));
    const tabLine = hero.querySelector('.ms-tab-line');
    const prevBtn = hero.querySelector('#ms-prev-btn');
    const nextBtn = hero.querySelector('#ms-next-btn');
    const uiLayer = hero.querySelector('.ms-ui');

    const capMeta = hero.querySelector('#ms-caption-meta');
    const capTitle = hero.querySelector('#ms-caption-title');
    const capSub = hero.querySelector('#ms-caption-sub');
    const ctaLink = hero.querySelector('#ms-shop-cta');
    const ctaLabel = hero.querySelector('#ms-shop-cta-label');

    if (!slides.length) return;

    let currentIdx = 0;
    let isAnimating = false;
    let pausedUntil = 0;
    let frameWidthPx = 1440;
    let unitPx = 1;

    // Offscreen canvas for accurate mega word sizing
    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');

    function layoutWords(isPortrait) {
      const visibleFrameW = isPortrait ? Math.min(1440, (window.innerWidth / unitPx) * 0.9) : 1310;
      const capCenterY = isPortrait ? 380 : 410;

      slides.forEach((slide) => {
        const wordEl = slide.querySelector('.ms-word');
        if (!wordEl) return;
        const text = wordEl.textContent.trim();
        const maxSize = isPortrait ? 310 : 415;

        let fontPx = maxSize;
        if (measureCtx) {
          measureCtx.font = '800 100px "League Spartan", sans-serif';
          const m = measureCtx.measureText(text);
          const inkW = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width || 300);
          const ratio = inkW / 100;
          const fitted = visibleFrameW / (ratio || 3);
          fontPx = Math.min(maxSize, Math.floor(fitted));
        }

        wordEl.style.fontSize = `${fontPx * unitPx}px`;
        wordEl.style.letterSpacing = fontPx < maxSize ? '-0.035em' : '-0.015em';
        const boxTop = (capCenterY - fontPx * 0.45) * unitPx;
        wordEl.style.top = `${boxTop}px`;
      });
    }

    function updateScale() {
      const vw = window.innerWidth;
      const vh = hero.clientHeight || window.innerHeight;
      const isPortrait = vw <= 820 || vh > vw;

      if (isPortrait) {
        unitPx = Math.min(vw / 640, Math.max(vh - 210, 360) / 620);
        document.body.style.setProperty('--ms-fy', '-14px');
      } else {
        unitPx = Math.min(vw / 1440, vh / 900);
        document.body.style.setProperty('--ms-fy', '0px');
      }

      const normPx = Math.max(0.55, Math.min(vw / 1440, vh / 900, 1.25));
      document.body.style.setProperty('--ms-u', `${unitPx}px`);
      document.body.style.setProperty('--ms-n', `${normPx}px`);
      frameWidthPx = 1440 * unitPx;

      layoutWords(isPortrait);
      moveTabLine(tabs[currentIdx], false);
    }

    function moveTabLine(tabEl, animate = true) {
      if (!tabLine || !tabEl) return;
      if (!animate) {
        tabLine.style.transition = 'none';
      } else {
        tabLine.style.transition = '';
      }
      tabLine.style.width = `${tabEl.offsetWidth}px`;
      tabLine.style.transform = `translateX(${tabEl.offsetLeft}px)`;
      if (!animate) {
        // Force reflow so future transitions animate smoothly
        void tabLine.offsetWidth;
        tabLine.style.transition = '';
      }
    }

    function updateCaptionAndLinks(slideEl) {
      const key = slideEl.getAttribute('data-product');
      const info = SLIDE_META[key];
      if (!info) return;

      if (capMeta) capMeta.textContent = info.index;
      if (capTitle) capTitle.textContent = info.title;
      if (capSub) capSub.textContent = info.sub;
      if (ctaLink) ctaLink.href = info.href;
      if (ctaLabel) ctaLabel.textContent = info.cta;
      hero.style.backgroundColor = info.bg;
    }

    function resetSlideTransforms(slideEl) {
      slideEl.style.clipPath = '';
      slideEl.querySelectorAll('.ms-layer').forEach((layer) => {
        layer.style.transform = '';
      });
    }

    function goToSlide(targetIdx, forcedDir = null) {
      const normalized = ((targetIdx % slides.length) + slides.length) % slides.length;
      if (normalized === currentIdx || isAnimating) return;

      const outSlide = slides[currentIdx];
      const inSlide = slides[normalized];
      const dir = forcedDir !== null ? forcedDir : normalized > currentIdx ? 1 : -1;

      tabs.forEach((tab, idx) => {
        const active = idx === normalized;
        tab.setAttribute('aria-current', active ? 'true' : 'false');
        if (active) moveTabLine(tab, !reduceMotionQuery.matches);
      });

      updateCaptionAndLinks(inSlide);

      if (reduceMotionQuery.matches) {
        outSlide.classList.remove('is-active', 'is-under');
        inSlide.classList.add('is-active');
        resetSlideTransforms(outSlide);
        resetSlideTransforms(inSlide);
        currentIdx = normalized;
        return;
      }

      isAnimating = true;
      inSlide.classList.remove('is-active');
      inSlide.classList.add('is-under');
      outSlide.classList.add('is-active');

      const inLayers = {
        word: inSlide.querySelector('.ms-layer-word'),
        shadow: inSlide.querySelector('.ms-layer-shadow'),
        bottle: inSlide.querySelector('.ms-layer-bottle'),
        botanical: inSlide.querySelector('.ms-layer-botanical'),
        corner: inSlide.querySelector('.ms-layer-corner')
      };
      const outLayers = Array.from(outSlide.querySelectorAll('.ms-layer'));

      // Position incoming slide off toward entry edge
      Object.entries(LAYER_FACTORS).forEach(([role, factor]) => {
        if (inLayers[role]) {
          inLayers[role].style.transform = `translateX(${dir * factor * frameWidthPx}px)`;
        }
      });

      const startTime = performance.now();
      const totalSettleMs = WIPE_MS * 0.92;

      function tick(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / WIPE_MS);
        const c = sampleCover(t);

        if (dir > 0) {
          outSlide.style.clipPath = `inset(0 ${(c * 100).toFixed(3)}% 0 0)`;
        } else {
          outSlide.style.clipPath = `inset(0 0 0 ${(c * 100).toFixed(3)}%)`;
        }

        const outShift = -dir * c * 0.14 * frameWidthPx;
        outLayers.forEach((layer) => {
          layer.style.transform = `translateX(${outShift}px)`;
        });

        const kRaw = (elapsed / WIPE_MS - 0.5) / 0.42;
        const k = easeOutQuad(kRaw);
        Object.entries(LAYER_FACTORS).forEach(([role, factor]) => {
          if (inLayers[role]) {
            const x = dir * (1 - k) * factor * frameWidthPx;
            inLayers[role].style.transform = `translateX(${x}px)`;
          }
        });

        if (t < 1 || elapsed < totalSettleMs) {
          requestAnimationFrame(tick);
        } else {
          outSlide.classList.remove('is-active', 'is-under');
          inSlide.classList.remove('is-under');
          inSlide.classList.add('is-active');
          resetSlideTransforms(outSlide);
          resetSlideTransforms(inSlide);
          currentIdx = normalized;
          isAnimating = false;
        }
      }

      requestAnimationFrame(tick);
    }

    function pauseAutoplay() {
      pausedUntil = Date.now() + INTERACTION_PAUSE_MS;
    }

    // Event bindings
    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', (e) => {
        if (e.detail > 0) tab.blur();
        pauseAutoplay();
        goToSlide(idx);
      });
    });

    prevBtn?.addEventListener('click', (e) => {
      if (e.detail > 0) prevBtn.blur();
      pauseAutoplay();
      goToSlide(currentIdx - 1, -1);
    });

    nextBtn?.addEventListener('click', (e) => {
      if (e.detail > 0) nextBtn.blur();
      pauseAutoplay();
      goToSlide(currentIdx + 1, 1);
    });

    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') {
        pauseAutoplay();
        goToSlide(currentIdx + 1, 1);
      } else if (e.key === 'ArrowLeft') {
        pauseAutoplay();
        goToSlide(currentIdx - 1, -1);
      }
    });

    // Touch / drag horizontal swipe on hero
    let ptrDown = false;
    let startX = 0;
    let startY = 0;

    hero.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      ptrDown = true;
      startX = e.clientX;
      startY = e.clientY;
    });

    window.addEventListener('pointerup', (e) => {
      if (!ptrDown) return;
      ptrDown = false;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        pauseAutoplay();
        goToSlide(dx < 0 ? currentIdx + 1 : currentIdx - 1, dx < 0 ? 1 : -1);
      }
    });

    // Randomize idle botanical phase & duration safely
    hero.querySelectorAll('.ms-piece-inner').forEach((inner, idx) => {
      const dur = (3.2 + ((idx * 0.37) % 1.8)).toFixed(2);
      const delay = (-((idx * 0.83) % 4.0)).toFixed(2);
      inner.style.setProperty('--dur', `${dur}s`);
      inner.style.setProperty('--delay', `${delay}s`);
    });

    // Subtle pointer-reactive tilt on active transparent Hero Cutout
    if (!reduceMotionQuery.matches && window.matchMedia('(pointer: fine)').matches) {
      hero.addEventListener(
        'pointermove',
        (e) => {
          if (isAnimating) return;
          const activeSlide = slides[currentIdx];
          const cutoutImg = activeSlide?.querySelector('.ms-bottle-img');
          if (!cutoutImg) return;

          const rect = hero.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;

          cutoutImg.style.setProperty('--hty', `${(nx * 12).toFixed(2)}deg`);
          cutoutImg.style.setProperty('--htx', `${(-ny * 8).toFixed(2)}deg`);
        },
        { passive: true }
      );

      hero.addEventListener('pointerleave', () => {
        slides.forEach((s) => {
          const cutoutImg = s.querySelector('.ms-bottle-img');
          if (cutoutImg) {
            cutoutImg.style.setProperty('--hty', '0deg');
            cutoutImg.style.setProperty('--htx', '0deg');
          }
        });
      });
    }

    // Autoplay cycle
    setInterval(() => {
      if (document.hidden || isAnimating || Date.now() < pausedUntil) return;
      if (window.scrollY > window.innerHeight * 0.65) return;
      goToSlide(currentIdx + 1, 1);
    }, AUTOPLAY_MS);

    // Reveal chrome smoothly once fonts settle (+ 1.6s failsafe)
    const reveal = () => {
      updateScale();
      uiLayer?.classList.add('is-ready');
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(reveal);
    }
    setTimeout(reveal, 1600);
    updateScale();
    updateCaptionAndLinks(slides[0]);

    window.addEventListener('resize', updateScale, { passive: true });
  }

  function initScrollHighlight() {
    const el = document.querySelector('[data-highlight-text]');
    if (!el) return;

    const raw = el.textContent.trim();
    const words = raw.split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="ms-hl-word">${w} </span>`).join('');

    const spans = Array.from(el.querySelectorAll('.ms-hl-word'));
    if (reduceMotionQuery.matches) {
      spans.forEach((s) => s.classList.add('is-lit'));
      return;
    }

    let rafId = 0;
    function update() {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const start = window.innerHeight * 0.85;
      const end = window.innerHeight * 0.25;
      const denom = start - end + rect.height * 0.35;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / (denom || 1)));
      const litCount = Math.floor(progress * spans.length);
      spans.forEach((span, idx) => {
        span.classList.toggle('is-lit', idx <= litCount);
      });
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!rafId) rafId = requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  }

  function initSpotlightCards() {
    const grid = document.getElementById('home-featured-products');
    if (!grid || window.matchMedia('(pointer: coarse), (prefers-reduced-motion: reduce)').matches) return;

    grid.addEventListener(
      'pointermove',
      (e) => {
        const cards = grid.querySelectorAll('.product-card');
        cards.forEach((card) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        });
      },
      { passive: true }
    );

    grid.addEventListener('pointerleave', () => {
      grid.querySelectorAll('.product-card').forEach((card) => {
        card.style.setProperty('--mx', '-999px');
        card.style.setProperty('--my', '-999px');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeroSlider();
    initScrollHighlight();
    initSpotlightCards();
  });
})();
