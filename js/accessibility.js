/**
 * BioLaunch — UDL Accessibility Controls
 * Text-size scaling, font choice (default / easy-read / serif), line spacing,
 * and high-contrast mode. All preferences persist in localStorage and apply
 * instantly. No external assets — fully offline / GitHub Pages friendly.
 *
 * Because every text size in styles.css is rem/em based, scaling the root
 * font-size scales the whole interface proportionally.
 */
(function (window, document) {
  'use strict';

  var SCALE_STEPS = [85, 92, 100, 112, 125, 140, 160]; // % of root font size
  var FONTS = ['default', 'readable', 'serif'];          // body[data-font]
  var FONT_LABELS = { 'default': 'Aa', 'readable': 'Aa', 'serif': 'Aa' };
  var SPACINGS = ['normal', 'loose', 'looser'];          // body[data-spacing]

  var KEY_SCALE = 'biolaunch_a11y_scale';
  var KEY_FONT = 'biolaunch_a11y_font';
  var KEY_SPACING = 'biolaunch_a11y_spacing';
  var KEY_CONTRAST = 'biolaunch_a11y_contrast';

  function read(key, fallback) {
    try { var v = localStorage.getItem(key); return v === null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  var A11y = {
    scaleIdx: SCALE_STEPS.indexOf(100),
    fontIdx: 0,
    spacingIdx: 0,
    contrast: false,

    init: function () {
      // Load saved preferences
      var savedScale = parseInt(read(KEY_SCALE, '100'), 10);
      var si = SCALE_STEPS.indexOf(savedScale);
      this.scaleIdx = si >= 0 ? si : SCALE_STEPS.indexOf(100);

      var fi = FONTS.indexOf(read(KEY_FONT, 'default'));
      this.fontIdx = fi >= 0 ? fi : 0;

      var spi = SPACINGS.indexOf(read(KEY_SPACING, 'normal'));
      this.spacingIdx = spi >= 0 ? spi : 0;

      this.contrast = read(KEY_CONTRAST, 'off') === 'on';

      this.apply();
      this.bind();
    },

    apply: function () {
      document.documentElement.style.fontSize = SCALE_STEPS[this.scaleIdx] + '%';

      var font = FONTS[this.fontIdx];
      if (font === 'default') { document.body.removeAttribute('data-font'); }
      else { document.body.setAttribute('data-font', font); }

      var spacing = SPACINGS[this.spacingIdx];
      if (spacing === 'normal') { document.body.removeAttribute('data-spacing'); }
      else { document.body.setAttribute('data-spacing', spacing); }

      if (this.contrast) { document.body.setAttribute('data-contrast', 'high'); }
      else { document.body.removeAttribute('data-contrast'); }

      this.reflectState();
    },

    reflectState: function () {
      var fontBtn = document.getElementById('a11y-font');
      if (fontBtn) fontBtn.classList.toggle('is-active', this.fontIdx !== 0);
      var spaceBtn = document.getElementById('a11y-spacing');
      if (spaceBtn) spaceBtn.classList.toggle('is-active', this.spacingIdx !== 0);
      var contrastBtn = document.getElementById('a11y-contrast');
      if (contrastBtn) contrastBtn.classList.toggle('is-active', this.contrast);
    },

    bumpScale: function (dir) {
      this.scaleIdx = Math.max(0, Math.min(SCALE_STEPS.length - 1, this.scaleIdx + dir));
      write(KEY_SCALE, SCALE_STEPS[this.scaleIdx]);
      this.apply();
    },

    cycleFont: function () {
      this.fontIdx = (this.fontIdx + 1) % FONTS.length;
      write(KEY_FONT, FONTS[this.fontIdx]);
      this.apply();
    },

    cycleSpacing: function () {
      this.spacingIdx = (this.spacingIdx + 1) % SPACINGS.length;
      write(KEY_SPACING, SPACINGS[this.spacingIdx]);
      this.apply();
    },

    toggleContrast: function () {
      this.contrast = !this.contrast;
      write(KEY_CONTRAST, this.contrast ? 'on' : 'off');
      this.apply();
    },

    resetAll: function () {
      this.scaleIdx = SCALE_STEPS.indexOf(100);
      this.fontIdx = 0;
      this.spacingIdx = 0;
      this.contrast = false;
      write(KEY_SCALE, 100);
      write(KEY_FONT, 'default');
      write(KEY_SPACING, 'normal');
      write(KEY_CONTRAST, 'off');
      this.apply();
    },

    bind: function () {
      var self = this;
      var on = function (id, fn) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };
      on('a11y-text-dec', function () { self.bumpScale(-1); });
      on('a11y-text-inc', function () { self.bumpScale(1); });
      on('a11y-font', function () { self.cycleFont(); });
      on('a11y-spacing', function () { self.cycleSpacing(); });
      on('a11y-contrast', function () { self.toggleContrast(); });
      on('a11y-reset', function () { self.resetAll(); });
    }
  };

  // Scripts are loaded at end of <body>, so the DOM already exists — apply
  // immediately to avoid a flash of unstyled scale.
  A11y.init();

  window.BioA11y = A11y;

})(window, document);
