// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.
// Runs synchronously in <head> to set the saved theme before first paint, which
// avoids a light/dark flash. Falls back to the CSS media query when nothing is stored.
(function () {
  try {
    var theme = localStorage.getItem('tassio_theme');
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.setAttribute('data-theme', theme);
    }
  } catch (e) {
    /* localStorage unavailable; the CSS media query handles first paint */
  }
})();
