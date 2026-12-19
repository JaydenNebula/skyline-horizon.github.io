/* ==========================================================================
   Horizon Code — motion & shared UI core ("Paper & Ink")
   Principle: everything departs from where it belongs and returns there.
   - Text never "flies in": lines rise out of a mask, swaps move 6-9px with
     direction, sections settle with a quiet 14px lift.
   ========================================================================== */
(function () {
  'use strict';
  var H = window.HorizonUI = window.HorizonUI || {};
  H.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  H.qs = function (sel, root) { return (root || document).querySelector(sel); };
  H.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  H.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  H.lerp = function (a, b, t) { return a + (b - a) * t; };
  H.easeOutCubic = function (t) { return 1 - Math.pow(1 - t, 3); };
  H.canAnimate = !!(window.Element && Element.prototype.animate);

  /* ---------------------------------------------------------------- format */
  H.fmtBytes = function (bytes, digits) {
    var units = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = 0, v = bytes;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    var d = typeof digits === 'number' ? digits : (i >= 3 ? 2 : 1);
    return v.toFixed(d) + ' ' + units[i];
  };
  H.fmtInt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

  /* ----------------------------------------------------------------- toast */
  H.toast = function (msg, ms) {
    var stack = document.getElementById('toastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toastStack';
      stack.setAttribute('role', 'status');
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<i></i><span></span>';
    el.lastChild.textContent = msg;
    stack.appendChild(el);
    while (stack.children.length > 3) stack.removeChild(stack.firstChild);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 340);
    }, ms || 2400);
  };

  /* ------------------------------------------------------------------ copy */
  H.copy = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  };
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ------------------------------------------------------------ FLIP helpers */
  /** Animate from a previously measured rect (where it came from) to its box. */
  H.flipFromRect = function (el, fromRect, opts) {
    opts = opts || {};
    if (H.reduce || !H.canAnimate || !el || !fromRect) return null;
    var last = el.getBoundingClientRect();
    if (!last.width || !last.height || !fromRect.width || !fromRect.height) return null;
    var dx = fromRect.left - last.left;
    var dy = fromRect.top - last.top;
    var sx = fromRect.width / last.width;
    var sy = fromRect.height / last.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return null;
    return el.animate([
      { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: opts.fromOpacity == null ? 0.55 : opts.fromOpacity },
      { transformOrigin: '0 0', transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }
    ], {
      duration: opts.duration || 600,
      easing: opts.easing || 'cubic-bezier(.22,1,.36,1)',
      fill: 'none'
    });
  };

  /** Animate back to a target rect (where it came from) and resolve when done. */
  H.flipToRect = function (el, toRect, opts) {
    opts = opts || {};
    if (H.reduce || !H.canAnimate || !el || !toRect) return Promise.resolve();
    var first = el.getBoundingClientRect();
    if (!first.width || !first.height) return Promise.resolve();
    var dx = toRect.left - first.left;
    var dy = toRect.top - first.top;
    var sx = toRect.width / first.width;
    var sy = toRect.height / first.height;
    var anim = el.animate([
      { transformOrigin: '0 0', transform: 'translate(0px,0px) scale(1,1)', opacity: 1 },
      { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: opts.toOpacity == null ? 0.3 : opts.toOpacity }
    ], {
      duration: opts.duration || 420,
      easing: opts.easing || 'cubic-bezier(.4,0,.2,1)',
      fill: 'forwards'
    });
    return new Promise(function (resolve) {
      anim.onfinish = function () { resolve(); };
      anim.oncancel = function () { resolve(); };
    });
  };

  /** Re-layout morph for panels whose content changes (series card, tabs). */
  H.morphContent = function (panel, renderFn, opts) {
    opts = opts || {};
    var first = panel.getBoundingClientRect();
    (panel.getAnimations ? panel.getAnimations() : []).forEach(function (a) { try { a.cancel(); } catch (e) { /* noop */ } });
    panel.style.minHeight = first.height + 'px';
    renderFn();
    var last = panel.getBoundingClientRect();
    panel.style.minHeight = last.height + 'px';
    void panel.offsetHeight;
    panel.style.minHeight = '';
    if (H.reduce || !H.canAnimate) return null;
    var a = panel.animate([
      { opacity: 0.3, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
    H.qsa('[data-stagger]', panel).forEach(function (el, i) {
      el.animate([
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 480, delay: 50 + i * 45, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    });
    return a;
  };

  /** Direction-aware text swap: old leaves one way, the new one arrives from the other. */
  H.swapText = function (el, text, dir) {
    if (!el) return;
    dir = dir === -1 ? -1 : 1;
    if (H.reduce || !H.canAnimate) { el.textContent = text; return; }
    var seq = el._swapSeq = (el._swapSeq || 0) + 1;
    (el._swapAnims || []).forEach(function (a) { try { a.cancel(); } catch (e) { /* noop */ } });
    var out = el.animate([
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(' + (-5 * dir) + 'px)' }
    ], { duration: 150, easing: 'cubic-bezier(.5,0,.75,0)' });
    el._swapAnims = [out];
    out.onfinish = function () {
      if (el._swapSeq !== seq) return;
      el.textContent = text;
      var inn = el.animate([
        { opacity: 0, transform: 'translateY(' + (8 * dir) + 'px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
      el._swapAnims = [inn];
    };
  };

  /* --------------------------------------------------- shared-element sheet */
  H.sheet = {
    open: function (sheet, trigger) {
      if (!sheet || sheet.classList.contains('is-open')) return;
      sheet._trigger = trigger || document.activeElement;
      sheet.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('no-scroll');
      document.body.classList.add('no-scroll');
      var panel = H.qs('.sheet-panel', sheet);
      var rect = trigger ? trigger.getBoundingClientRect() : null;
      if (panel) {
        if (rect) H.flipFromRect(panel, rect, { duration: 580, fromOpacity: 0.6 });
        var focusable = H.qs('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', panel);
        if (focusable) setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 70);
      }
      sheet.dispatchEvent(new CustomEvent('sheet:open'));
    },
    close: function (sheet) {
      if (!sheet || !sheet.classList.contains('is-open')) return;
      var panel = H.qs('.sheet-panel', sheet);
      var trigger = sheet._trigger;
      var finish = function () {
        sheet.classList.remove('is-open');
        sheet.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('no-scroll');
        document.body.classList.remove('no-scroll');
        if (trigger && trigger.isConnected && trigger.focus) { try { trigger.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
        sheet.dispatchEvent(new CustomEvent('sheet:close'));
      };
      if (panel && trigger && trigger.isConnected && !H.reduce && H.canAnimate) {
        var tr = trigger.getBoundingClientRect();
        H.flipToRect(panel, tr, { duration: 400 }).then(finish);
      } else {
        finish();
      }
    }
  };

  /* ------------------------------------------------------------------- nav */
  H.initNav = function () {
    var nav = H.qs('.nav');
    if (nav) {
      var ticking = false;
      var onScroll = function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          nav.classList.toggle('is-scrolled', window.scrollY > 10);
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    var pill = H.qs('.nav-pill');
    var links = H.qsa('.nav-links a');
    if (pill && links.length) {
      var move = function (a, instant) {
        var wrap = a.parentNode;
        var wr = wrap.getBoundingClientRect();
        var ar = a.getBoundingClientRect();
        var left = ar.left - wr.left;
        if (instant || H.reduce) pill.style.transition = 'none';
        else pill.style.transition = 'transform .52s cubic-bezier(.16,1,.3,1), width .52s cubic-bezier(.16,1,.3,1), opacity .3s';
        pill.style.opacity = '1';
        pill.style.width = ar.width + 'px';
        pill.style.transform = 'translateX(' + left + 'px)';
        if (instant || H.reduce) { void pill.offsetHeight; pill.style.transition = ''; }
      };
      var active = H.qs('.nav-links a.is-active');
      var place = function () {
        if (active) move(active, true);
        else pill.style.opacity = '0';
      };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
      place();
      setTimeout(place, 360);
      window.addEventListener('resize', place);
      links.forEach(function (a) {
        a.addEventListener('mouseenter', function () { move(a); });
        a.addEventListener('focus', function () { move(a); });
      });
      var wrap = links[0].parentNode;
      wrap.addEventListener('mouseleave', function () { if (active) move(active); else pill.style.opacity = '0'; });
    }
    var burger = H.qs('.nav-burger');
    var menu = H.qs('.mobile-menu');
    if (burger && menu) {
      var setOpen = function (open) {
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        menu.classList.toggle('is-open', open);
        burger.classList.toggle('is-open', open);
      };
      burger.addEventListener('click', function () { setOpen(!menu.classList.contains('is-open')); });
      H.qsa('a', menu).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
      document.addEventListener('click', function (e) {
        if (!menu.classList.contains('is-open')) return;
        if (menu.contains(e.target) || burger.contains(e.target)) return;
        setOpen(false);
      });
      window.addEventListener('resize', function () { if (window.innerWidth > 940) setOpen(false); });
    }
  };

  /* -------------------------------------------------------------- progress */
  H.initProgress = function () {
    var bar = document.getElementById('progressBar');
    if (!bar) return;
    var ticking = false;
    var update = function () {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? H.clamp(window.scrollY / max, 0, 1) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    };
    var req = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    update();
  };

  /* ---------------------------------------------------------------- reveal */
  function markIn(el) { el.classList.add('is-in'); }

  H.initReveal = function () {
    var els = H.qsa('[data-reveal]');
    els.forEach(function (el) {
      var d = el.getAttribute('data-delay');
      if (d) el.style.setProperty('--d', (parseInt(d, 10) / 1000) + 's');
    });
    if (!('IntersectionObserver' in window) || H.reduce) { els.forEach(markIn); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { markIn(en.target); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  };

  /* Masked line reveals for display headings: <h2 data-reveal-lines> */
  H.initLines = function () {
    var groups = H.qsa('[data-reveal-lines]');
    if (!groups.length) return;
    if (!('IntersectionObserver' in window) || H.reduce) { groups.forEach(markIn); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { markIn(en.target); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.15 });
    groups.forEach(function (g) { io.observe(g); });
  };

  /* --------------------------------------------------------------- countup */
  H.initCountUp = function () {
    var els = H.qsa('[data-count]');
    if (!els.length) return;
    var run = function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      if (H.reduce) { el.textContent = target.toFixed(decimals); return; }
      var t0 = performance.now(), dur = 1400;
      var step = function (now) {
        var p = H.clamp((now - t0) / dur, 0, 1);
        var v = target * (1 - Math.pow(1 - p, 4));
        el.textContent = decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.5 });
    els.forEach(function (el) { io.observe(el); });
  };

  /* ------------------------------------------------------------- accordion */
  H.initAccordion = function () {
    H.qsa('.faq').forEach(function (faq) {
      var items = H.qsa('.faq-item', faq);
      items.forEach(function (item) {
        var q = H.qs('.faq-q', item);
        if (!q || q._accBound) return;
        q._accBound = true;
        q.setAttribute('aria-expanded', item.classList.contains('is-open') ? 'true' : 'false');
        q.addEventListener('click', function () {
          var willOpen = !item.classList.contains('is-open');
          items.forEach(function (o) {
            if (o === item) return;
            o.classList.remove('is-open');
            var oq = H.qs('.faq-q', o);
            if (oq) oq.setAttribute('aria-expanded', 'false');
          });
          item.classList.toggle('is-open', willOpen);
          q.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });
      });
    });
  };

  /* ----------------------------------------------------------- copy buttons */
  H.initCopyButtons = function () {
    H.qsa('[data-copy]').forEach(function (btn) {
      if (btn._copyBound) return;
      btn._copyBound = true;
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-copy');
        if (val === 'target') {
          var sel = btn.getAttribute('data-copy-target');
          var t = sel ? H.qs(sel) : null;
          val = t ? (t.getAttribute('data-copy-text') || t.textContent) : '';
        }
        H.copy(val).then(function (ok) {
          if (!ok) { H.toast('复制失败，请手动选择文本'); return; }
          if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);
          var prev = btn.getAttribute('data-label');
          btn.classList.add('is-done');
          btn.textContent = '已复制 ✓';
          H.toast('已复制到剪贴板');
          clearTimeout(btn._copyT);
          btn._copyT = setTimeout(function () {
            btn.classList.remove('is-done');
            btn.textContent = prev;
          }, 1700);
        });
      });
    });
  };

  /* ------------------------------------------------------------- sheet init */
  H.initSheets = function () {
    H.qsa('.sheet').forEach(function (sheet) {
      if (sheet._sheetBound) return;
      sheet._sheetBound = true;
      sheet.setAttribute('aria-hidden', sheet.classList.contains('is-open') ? 'false' : 'true');
      sheet.addEventListener('click', function (e) {
        if (e.target === sheet || e.target.closest('[data-sheet-close]')) H.sheet.close(sheet);
      });
      sheet.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { H.sheet.close(sheet); return; }
        if (e.key !== 'Tab') return;
        var f = H.qsa('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', sheet).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      H.qsa('.sheet.is-open').forEach(function (s) { H.sheet.close(s); });
    });
  };

  /* --------------------------------------------------------------- icon set */
  H.icons = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 2v3"/><path d="M4.2 10.2l2.1 1.2"/><path d="M19.8 10.2l-2.1 1.2"/><path d="M2 22h20"/><path d="M12 7V5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>'
  };

  /* ---------------------------------------------------------------- boot */
  H.initCore = function () {
    H.initNav();
    H.initProgress();
    H.initReveal();
    H.initLines();
    H.initCountUp();
    H.initAccordion();
    H.initCopyButtons();
    H.initSheets();
    var y = H.qs('[data-year]');
    if (y) y.textContent = new Date().getFullYear();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { document.body.classList.add('is-ready'); });
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', H.initCore);
  else H.initCore();
})();
