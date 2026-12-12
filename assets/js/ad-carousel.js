/**
 * AFYALISHE WELLNESS — 3D PRODUCT AD CAROUSEL & CAMPAIGN LIGHTBOX ENGINE
 * Physics-driven 3D coverflow stage for all 11 revamped product ads +
 * interactive cursor tilt/specular glare + 4-poster campaign lightbox.
 */

(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function initAdShowcase() {
    const section = document.getElementById('ad-carousel-section');
    const stage = document.getElementById('ad-coverflow-stage');
    const track = document.getElementById('ad-coverflow-track');
    const filterWrap = document.getElementById('ad-filter-pills');
    const counterEl = document.getElementById('ad-stage-counter');
    const prevBtn = document.getElementById('ad-prev-btn');
    const nextBtn = document.getElementById('ad-next-btn');

    const spotKicker = document.getElementById('ad-spotlight-kicker');
    const spotTitle = document.getElementById('ad-spotlight-title');
    const spotMeta = document.getElementById('ad-spotlight-meta');
    const spotAddBtn = document.getElementById('ad-spotlight-add');
    const spotWaLink = document.getElementById('ad-spotlight-wa');

    if (!section || !stage || !track || !window.AFYALISHE_STORE) return;

    const allProducts = window.AFYALISHE_STORE.products || [];
    const categories = window.AFYALISHE_STORE.categories || [];

    let activeCategory = 'all';
    let products = allProducts.slice();
    let currentPos = 0;
    let targetPos = 0;
    let activeIdx = 0;
    let cards = [];
    let rafId = null;

    // Pointer drag state
    let isDragging = false;
    let dragStartX = 0;
    let dragStartPos = 0;
    let didDrag = false;
    let pointerTiltX = 0;
    let pointerTiltY = 0;

    function buildFilters() {
      if (!filterWrap) return;
      filterWrap.innerHTML = categories
        .map((cat) => {
          const count =
            cat.id === 'all'
              ? allProducts.length
              : allProducts.filter((p) => p.category === cat.id).length;
          return `<button type="button" class="ad-filter-btn ${cat.id === activeCategory ? 'is-active' : ''}" data-cat="${cat.id}">${cat.name} (${count})</button>`;
        })
        .join('');

      filterWrap.querySelectorAll('.ad-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextCat = btn.dataset.cat || 'all';
          if (nextCat === activeCategory) return;
          activeCategory = nextCat;
          filterWrap.querySelectorAll('.ad-filter-btn').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.cat === activeCategory);
          });
          products =
            activeCategory === 'all'
              ? allProducts.slice()
              : allProducts.filter((p) => p.category === activeCategory);
          currentPos = 0;
          targetPos = 0;
          activeIdx = 0;
          buildCards();
          updateSpotlight(0);
          renderFrame();
        });
      });
    }

    function buildCards() {
      track.innerHTML = '';
      cards = products.map((p, idx) => {
        const el = document.createElement('article');
        el.className = 'ad-card-item';
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', `${p.name} — ${p.categoryName}`);

        const sizesText = (p.sizes || []).slice(0, 3).join(' · ');

        el.innerHTML = `
          <div class="ad-card-media">
            <img src="${p.image}?v=4" alt="${p.name}" loading="${idx < 3 ? 'eager' : 'lazy'}" draggable="false">
            <div class="ad-card-glare" aria-hidden="true"></div>
            <div class="ad-card-caption">
              <strong>${p.name}</strong>
              <span>${sizesText}</span>
            </div>
          </div>
        `;

        el.addEventListener('click', () => {
          if (didDrag) return;
          const n = products.length;
          const currMod = ((Math.round(targetPos) % n) + n) % n;
          if (idx === currMod) {
            window.location.href = `product.html?id=${p.id}`;
          } else {
            goToIndex(idx);
          }
        });

        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            goToIndex(idx);
          }
        });

        // Specular glare + subtle 3D pointer tilt on active center card
        el.addEventListener('pointermove', (e) => {
          if (reduceMotion.matches || !el.classList.contains('is-center') || isDragging) return;
          const rect = el.getBoundingClientRect();
          const rx = (e.clientX - rect.left) / rect.width;
          const ry = (e.clientY - rect.top) / rect.height;
          el.style.setProperty('--gx', `${(rx * 100).toFixed(1)}%`);
          el.style.setProperty('--gy', `${(ry * 100).toFixed(1)}%`);
          pointerTiltY = (rx - 0.5) * 14;
          pointerTiltX = -(ry - 0.5) * 10;
        });

        el.addEventListener('pointerleave', () => {
          pointerTiltX = 0;
          pointerTiltY = 0;
        });

        track.appendChild(el);
        return el;
      });
    }

    function shortestOffset(idx, pos, n) {
      let diff = idx - pos;
      if (n > 2) {
        diff = ((((diff + n / 2) % n) + n) % n) - n / 2;
      }
      return diff;
    }

    function goToIndex(idx) {
      const n = products.length;
      if (!n) return;
      const diff = shortestOffset(idx, targetPos, n);
      targetPos += diff;
      pointerTiltX = 0;
      pointerTiltY = 0;
    }

    function step(delta) {
      if (!products.length) return;
      targetPos = Math.round(targetPos) + delta;
      pointerTiltX = 0;
      pointerTiltY = 0;
    }

    function updateSpotlight(idx) {
      const p = products[idx];
      if (!p) return;

      const num = String(idx + 1).padStart(2, '0');
      const tot = String(products.length).padStart(2, '0');
      if (counterEl) counterEl.textContent = `${num} / ${tot}`;
      if (spotKicker) {
        spotKicker.textContent = `${p.categoryName} · ${p.priceText || ''} · ${(p.sizes || []).join(' · ')}`;
      }
      if (spotTitle) spotTitle.textContent = p.name;
      if (spotMeta) {
        spotMeta.textContent = `${p.description} Suggested use: ${p.suggestedUse}.`;
      }
      if (spotAddBtn) {
        spotAddBtn.dataset.productId = p.id;
      }
      if (spotWaLink) {
        spotWaLink.href = window.AFYALISHE_STORE.getWhatsAppOrderLink(p);
      }

      section.style.setProperty('--ad-accent', p.accent || '#5C8D40');
    }

    function renderFrame() {
      const n = products.length;
      if (!n) return;

      if (!isDragging) {
        if (reduceMotion.matches) {
          currentPos = targetPos;
        } else {
          currentPos += (targetPos - currentPos) * 0.14;
        }
      }

      const vw = window.innerWidth;
      const spreadX = vw < 640 ? 165 : vw < 1024 ? 225 : 272;

      let closestIdx = 0;
      let closestDist = Infinity;

      for (let i = 0; i < n; i++) {
        const card = cards[i];
        const offset = shortestOffset(i, currentPos, n);
        const abs = Math.abs(offset);

        if (abs < closestDist) {
          closestDist = abs;
          closestIdx = i;
        }

        // Hide far-back cards smoothly to prevent overlap clutter
        if (abs > 2.75) {
          card.style.opacity = '0';
          card.style.pointerEvents = 'none';
          card.style.zIndex = '0';
          continue;
        }

        const isCenter = abs < 0.35;
        const tx = offset * spreadX;
        const tz = -Math.min(abs, 2.4) * 165;
        const ty = Math.pow(Math.min(abs, 2.2), 1.4) * 12;
        const baseRotY = Math.max(-36, Math.min(36, -offset * 22));
        const rotY = isCenter ? baseRotY + pointerTiltY * (1 - abs * 2) : baseRotY;
        const rotX = isCenter ? pointerTiltX * (1 - abs * 2) : 0;
        const scale = Math.max(0.68, 1.04 - abs * 0.17);
        const opacity = Math.max(0, 1 - Math.max(0, abs - 1.35) * 0.72);

        card.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(Math.round(100 - abs * 25));
        card.style.pointerEvents = abs < 2.2 ? 'auto' : 'none';
        card.classList.toggle('is-center', isCenter);
      }

      if (closestIdx !== activeIdx) {
        activeIdx = closestIdx;
        updateSpotlight(closestIdx);
      }

      rafId = requestAnimationFrame(renderFrame);
    }

    // Drag / Swipe Controls
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      isDragging = true;
      didDrag = false;
      dragStartX = e.clientX;
      dragStartPos = currentPos;
      stage.classList.add('is-dragging');
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    stage.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 7) didDrag = true;
      const divisor = window.innerWidth < 640 ? 210 : 280;
      currentPos = dragStartPos - dx / divisor;
      targetPos = currentPos;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove('is-dragging');
      try {
        stage.releasePointerCapture(e.pointerId);
      } catch (_) {}
      targetPos = Math.round(currentPos);
      setTimeout(() => {
        didDrag = false;
      }, 60);
    };

    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    prevBtn?.addEventListener('click', () => step(-1));
    nextBtn?.addEventListener('click', () => step(1));

    spotAddBtn?.addEventListener('click', async () => {
      const pid = spotAddBtn.dataset.productId || (products[activeIdx] && products[activeIdx].id);
      if (!pid) return;
      const origHtml = spotAddBtn.innerHTML;
      spotAddBtn.disabled = true;
      spotAddBtn.textContent = 'Adding...';
      try {
        await window.AFYALISHE_STORE.addToCart(pid, null, null, 1);
        spotAddBtn.textContent = 'Added to Cart';
        window.AFYALISHE_UI?.showToast('Added to cart.');
        window.AFYALISHE_UI?.openCartDrawer();
      } catch (err) {
        window.AFYALISHE_UI?.showToast(err.message || 'Could not add item.');
      } finally {
        setTimeout(() => {
          spotAddBtn.disabled = false;
          spotAddBtn.innerHTML = origHtml;
        }, 700);
      }
    });

    // Gentle auto-advance only when visible & untouched
    let lastInteract = 0;
    const markInteract = () => {
      lastInteract = Date.now();
    };
    section.addEventListener('pointerdown', markInteract, { passive: true });
    section.addEventListener('click', markInteract, { passive: true });

    setInterval(() => {
      if (document.hidden || isDragging || reduceMotion.matches) return;
      if (Date.now() - lastInteract < 9000) return;
      const rect = section.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.25) {
        step(1);
      }
    }, 5200);

    buildFilters();
    buildCards();
    updateSpotlight(0);
    rafId = requestAnimationFrame(renderFrame);
  }

  function initCampaignPosters() {
    const grid = document.getElementById('campaign-posters-grid');
    if (!grid || !window.AFYALISHE_STORE?.campaignPosters) return;

    const posters = window.AFYALISHE_STORE.campaignPosters;

    grid.innerHTML = posters
      .map(
        (item, idx) => `
      <article class="campaign-poster-card" data-poster-idx="${idx}" role="button" tabindex="0" aria-label="Open ${item.title} campaign ad">
        <div class="campaign-poster-frame">
          <img src="${item.image}?v=4" alt="${item.title} — ${item.campaign}" loading="lazy">
        </div>
        <div class="campaign-poster-footer">
          <div>
            <strong>${item.title}</strong>
            <span>${item.campaign}</span>
          </div>
          <span class="campaign-poster-expand" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 3 21 3 21 9"></polyline>
              <polyline points="9 21 3 21 3 15"></polyline>
              <line x1="21" y1="3" x2="14" y2="10"></line>
              <line x1="3" y1="21" x2="10" y2="14"></line>
            </svg>
          </span>
        </div>
      </article>
    `
      )
      .join('');

    // Build Lightbox Modal once
    let lightbox = document.getElementById('ad-campaign-lightbox');
    if (!lightbox) {
      lightbox = document.createElement('div');
      lightbox.id = 'ad-campaign-lightbox';
      lightbox.className = 'ad-lightbox';
      lightbox.setAttribute('role', 'dialog');
      lightbox.setAttribute('aria-modal', 'true');
      lightbox.innerHTML = `
        <div class="ad-lightbox-panel">
          <button type="button" class="ad-lightbox-close" aria-label="Close campaign preview">&times;</button>
          <div class="ad-lightbox-img-wrap">
            <img id="ad-lb-img" src="" alt="">
          </div>
          <div class="ad-lightbox-copy">
            <span class="ad-lightbox-kicker" id="ad-lb-kicker"></span>
            <h3 id="ad-lb-title"></h3>
            <p id="ad-lb-sub"></p>
            <div class="ad-lightbox-actions">
              <button type="button" id="ad-lb-add" class="btn btn-primary btn-lg">Add to Cart</button>
              <a id="ad-lb-detail" href="#" class="btn btn-secondary" style="color: #F4F1ED; border-color: rgba(255,255,255,0.35);">View Product Details</a>
              <a id="ad-lb-wa" href="#" target="_blank" rel="noopener noreferrer" style="font-size: 13px; color: rgba(244,241,237,0.78); text-align: center; text-decoration: underline; margin-top: 4px;">Need help? Ask on WhatsApp</a>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(lightbox);
    }

    const lbImg = lightbox.querySelector('#ad-lb-img');
    const lbKicker = lightbox.querySelector('#ad-lb-kicker');
    const lbTitle = lightbox.querySelector('#ad-lb-title');
    const lbSub = lightbox.querySelector('#ad-lb-sub');
    const lbWa = lightbox.querySelector('#ad-lb-wa');
    const lbAdd = lightbox.querySelector('#ad-lb-add');
    const lbDetail = lightbox.querySelector('#ad-lb-detail');
    const lbClose = lightbox.querySelector('.ad-lightbox-close');

    const closeLightbox = () => lightbox.classList.remove('is-open');

    const openLightbox = (idx) => {
      const item = posters[idx];
      if (!item) return;
      const product = window.AFYALISHE_STORE.products.find((p) => p.id === item.id);
      if (lbImg) {
        lbImg.src = `${item.image}?v=4`;
        lbImg.alt = `${item.title} — ${item.campaign}`;
      }
      if (lbKicker) lbKicker.textContent = item.campaign;
      if (lbTitle) lbTitle.textContent = item.title;
      if (lbSub) lbSub.textContent = item.subtitle;
      if (lbDetail) lbDetail.href = `product.html?id=${item.id}`;
      if (lbAdd) lbAdd.dataset.productId = item.id;
      if (lbWa) {
        lbWa.href = product
          ? window.AFYALISHE_STORE.getWhatsAppOrderLink(product)
          : 'https://wa.me/254759561657';
      }
      lightbox.classList.add('is-open');
    };

    lbAdd?.addEventListener('click', async () => {
      const pid = lbAdd.dataset.productId;
      if (!pid) return;
      lbAdd.disabled = true;
      lbAdd.textContent = 'Adding...';
      try {
        await window.AFYALISHE_STORE.addToCart(pid, null, null, 1);
        closeLightbox();
        window.AFYALISHE_UI?.showToast('Added to cart.');
        window.AFYALISHE_UI?.openCartDrawer();
      } catch (err) {
        window.AFYALISHE_UI?.showToast(err.message || 'Could not add item.');
      } finally {
        lbAdd.disabled = false;
        lbAdd.textContent = 'Add to Cart';
      }
    });

    grid.querySelectorAll('.campaign-poster-card').forEach((card) => {
      const idx = Number(card.dataset.posterIdx || 0);
      card.addEventListener('click', () => openLightbox(idx));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(idx);
        }
      });
    });

    lbClose?.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) {
        closeLightbox();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAdShowcase();
    initCampaignPosters();
  });
})();
