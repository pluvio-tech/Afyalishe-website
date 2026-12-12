/**
 * AFYALISHE WELLNESS - SINGLE PRODUCT INTERACTIVE 3D/ZOOM VIEWER
 * Cursor tilt, drag-to-rotate with inertia, and hover zoom
 */

(function () {
  const config = window.AFYALISHE_MOTION_CONFIG?.productViewer;
  if (!config || !config.enabled) return;

  function initProductViewer() {
    const viewer = document.querySelector('.product-interactive-viewer, .product-viewer-box');
    const stageCard = viewer?.querySelector('.product-viewer-stage-card') || viewer?.querySelector('.product-3d-target-img');
    const targetImg = viewer?.querySelector('.product-3d-target-img');
    const glareEl = viewer?.querySelector('.viewer-specular-glare');
    if (!viewer || !stageCard || !targetImg) return;

    let rotY = 0;
    let rotX = 0;
    let targetRotY = 0;
    let targetRotX = 0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let isZoomed = false;
    let animId = null;

    function render() {
      rotY += (targetRotY - rotY) * 0.12;
      rotX += (targetRotX - rotX) * 0.12;

      const scale = isZoomed ? config.zoomFactor : 1.0;
      stageCard.style.transform = `perspective(1050px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale3d(${scale}, ${scale}, 1)`;

      if (Math.abs(targetRotY - rotY) > 0.05 || Math.abs(targetRotX - rotX) > 0.05 || isDragging) {
        animId = requestAnimationFrame(render);
      } else {
        animId = null;
      }
    }

    // Cursor Follow Tilt + Specular Glare
    viewer.addEventListener('mousemove', (e) => {
      const rect = viewer.getBoundingClientRect();
      const rx = (e.clientX - rect.left) / rect.width;
      const ry = (e.clientY - rect.top) / rect.height;
      if (glareEl) {
        glareEl.style.setProperty('--vx', `${(rx * 100).toFixed(1)}%`);
        glareEl.style.setProperty('--vy', `${(ry * 100).toFixed(1)}%`);
      }
      if (isDragging) return;
      const normX = rx * 2 - 1;
      const normY = ry * 2 - 1;

      targetRotY = normX * config.maxTiltAngle;
      targetRotX = -normY * config.maxTiltAngle;

      if (!animId) animId = requestAnimationFrame(render);
    });

    viewer.addEventListener('mouseleave', () => {
      if (!isDragging) {
        targetRotY = 0;
        targetRotX = 0;
        isZoomed = false;
        const zoomBtn = viewer.querySelector('.btn-zoom-toggle');
        if (zoomBtn) zoomBtn.textContent = 'Zoom 1.25x';
        if (!animId) animId = requestAnimationFrame(render);
      }
    });

    // Drag-to-Rotate
    if (config.allowDragRotate) {
      viewer.addEventListener('mousedown', (e) => {
        if (e.target.closest('button')) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        viewer.style.cursor = 'grabbing';
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        startX = e.clientX;
        startY = e.clientY;

        targetRotY += deltaX * 0.45;
        targetRotX -= deltaY * 0.35;

        targetRotY = Math.max(-32, Math.min(32, targetRotY));
        targetRotX = Math.max(-24, Math.min(24, targetRotX));

        if (!animId) animId = requestAnimationFrame(render);
      });

      window.addEventListener('mouseup', () => {
        if (isDragging) {
          isDragging = false;
          viewer.style.cursor = 'grab';
        }
      });

      // Touch drag
      viewer.addEventListener('touchstart', (e) => {
        if (e.target.closest('button')) return;
        if (e.touches.length === 1) {
          isDragging = true;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        }
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (!isDragging || e.touches.length !== 1) return;
        const deltaX = e.touches[0].clientX - startX;
        const deltaY = e.touches[0].clientY - startY;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;

        targetRotY = Math.max(-28, Math.min(28, targetRotY + deltaX * 0.45));
        targetRotX = Math.max(-22, Math.min(22, targetRotX - deltaY * 0.35));

        if (!animId) animId = requestAnimationFrame(render);
      }, { passive: true });

      window.addEventListener('touchend', () => {
        isDragging = false;
      });
    }

    // Zoom Toggle Button
    const zoomBtn = viewer.querySelector('.btn-zoom-toggle');
    if (zoomBtn) {
      zoomBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isZoomed = !isZoomed;
        zoomBtn.textContent = isZoomed ? 'Reset View' : 'Zoom 1.25x';
        zoomBtn.classList.toggle('is-active', isZoomed);
        if (!animId) animId = requestAnimationFrame(render);
      });
    }

    // Studio Ad / Campaign Poster Toggle
    const modeBtn = viewer.querySelector('.btn-poster-toggle');
    if (modeBtn) {
      modeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const showingPoster = modeBtn.classList.toggle('is-active');
        const studioSrc = modeBtn.dataset.studioSrc;
        const posterSrc = modeBtn.dataset.posterSrc;
        if (showingPoster && posterSrc) {
          targetImg.src = posterSrc;
          modeBtn.textContent = 'Studio Ad View';
        } else if (studioSrc) {
          targetImg.src = studioSrc;
          modeBtn.textContent = 'Campaign Poster';
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProductViewer);
  } else {
    initProductViewer();
  }

  window.initProductViewer = initProductViewer;
})();
