/* Yunchae Cho — shared site behavior
   theme toggle · pointer sheen on glass · scroll reveal · missing-image fallback · photo lightbox */

(function () {
  var root = document.documentElement;

  /* ---------- theme (light / dark, remembered per visitor) ---------- */
  var toggle = document.getElementById('themeToggle');

  function currentTheme() {
    var set = root.getAttribute('data-theme');
    if (set) return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function labelToggle() {
    if (!toggle) return;
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    toggle.setAttribute('aria-label', 'Switch to ' + next + ' theme');
    toggle.title = 'Switch to ' + next + ' theme';
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('site-theme', next); } catch (e) {}
      labelToggle();
    });
    labelToggle();
  }

  /* ---------- pointer sheen: light follows the cursor across glass ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.glass.is-interactive').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- scroll reveal ---------- */
  if ('IntersectionObserver' in window &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

    document.querySelectorAll('[data-reveal]').forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (i % 3) * 70 + 'ms';
      io.observe(el);
    });
  }

  /* ---------- images not uploaded yet show a tidy placeholder ---------- */
  function markMissing(img) {
    var box = document.createElement('div');
    box.className = 'img-missing';
    box.textContent = img.getAttribute('data-missing') || 'Image coming soon';
    img.replaceWith(box);
  }

  document.querySelectorAll('img[data-missing]').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) markMissing(img);
    else img.addEventListener('error', function () { markMissing(img); });
  });

  /* ---------- photo lightbox ---------- */
  var box = document.getElementById('lightbox');
  if (box && typeof box.showModal === 'function') {
    var big = box.querySelector('img');

    document.querySelectorAll('.photo').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var img = btn.querySelector('img');
        if (!img) return;
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        box.showModal();
      });
    });

    box.addEventListener('click', function (e) {
      if (e.target === box) box.close();
    });
    box.querySelector('[data-close]').addEventListener('click', function () { box.close(); });
  }
})();

/* ---------- case-study table of contents: highlight the section in view ---------- */
(function () {
  var links = document.querySelectorAll('.toc a[href^="#"]');
  if (!links.length || !('IntersectionObserver' in window)) return;
  var map = {};
  links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
  var visible = {};
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
    var current = null;
    Object.keys(map).some(function (id) { if (visible[id]) { current = id; return true; } return false; });
    if (!current) return;
    links.forEach(function (a) { a.classList.toggle('is-active', a === map[current]); });
  }, { rootMargin: '-30% 0px -60% 0px' });
  Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
})();

/* Step strip: scroll buttons + edge state */
document.querySelectorAll('.strip-wrap').forEach(function (wrap) {
  var strip = wrap.querySelector('.step-strip');
  if (!strip) return;
  function update() {
    var max = strip.scrollWidth - strip.clientWidth;
    wrap.classList.toggle('at-end', strip.scrollLeft >= max - 4);
    wrap.classList.toggle('scrolled', strip.scrollLeft > 4);
  }
  function go(dir) { strip.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: 'smooth' }); }
  var n = wrap.querySelector('.strip-next'), p = wrap.querySelector('.strip-prev');
  if (n) n.addEventListener('click', function () { go(1); });
  if (p) p.addEventListener('click', function () { go(-1); });
  strip.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

/* Discourage copying: block copy and cut everywhere; right-click and dragging only on images */
['copy', 'cut'].forEach(function (type) {
  document.addEventListener(type, function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('input, textarea, [contenteditable]')) return;
    e.preventDefault();
  });
});
['contextmenu', 'dragstart'].forEach(function (type) {
  document.addEventListener(type, function (e) {
    if (e.target && e.target.tagName === 'IMG') e.preventDefault();
  });
});

/* ---------- case-study images: open in an in-page viewer instead of a new tab ---------- */
(function () {
  var links = Array.prototype.filter.call(document.querySelectorAll('a[href]'), function (a) {
    return /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(a.getAttribute('href'));
  });
  if (!links.length) return;
  var box = document.getElementById('lightbox');
  if (!box) {
    box = document.createElement('dialog');
    box.className = 'lightbox is-wide';
    box.id = 'lightbox';
    box.setAttribute('aria-label', 'Image viewer');
    box.innerHTML = '<img src="" alt=""><button class="icon-btn" type="button" data-close aria-label="Close"><i class="bi bi-x-lg" aria-hidden="true"></i></button>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.querySelector('[data-close]').addEventListener('click', function () { box.close(); });
  }
  if (typeof box.showModal !== 'function') return;
  var big = box.querySelector('img');
  if (box.classList.contains('is-wide')) big.addEventListener('click', function () { box.close(); });
  links.forEach(function (a) {
    a.removeAttribute('target');
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var thumb = a.querySelector('img');
      big.src = a.getAttribute('href');
      big.alt = thumb ? thumb.alt : '';
      box.showModal();
    });
  });
})();
