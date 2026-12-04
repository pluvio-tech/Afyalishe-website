/**
 * AFYALISHE WELLNESS - CUSTOM CURSOR MODULE
 * Disabled sitewide per user preference: uses clean native OS cursor only.
 */

(function () {
  'use strict';

  document.querySelectorAll('.custom-cursor-dot, .custom-cursor-ring').forEach((el) => el.remove());

  // No-op hook preserved for main.js compatibility
  window.initCustomCursorHover = function () {};
})();
