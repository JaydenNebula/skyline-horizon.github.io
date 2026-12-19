/* ==========================================================================
   Horizon Code — motion & shared UI core
   Principle: an element always departs from where it came and returns there.
   ========================================================================== */
(function () {
  'use strict';
  var H = window.HorizonUI = window.HorizonUI || {};
  H.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  H.qs = function (sel, root) { return (root || document).querySelector(sel); };
  H.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  H.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  H.lerp = function (a, b, t) { return a + (b - a) * t; };
  H.easeOutCubic = function (t) { return 1 - Math.pow(1 - t, 3); };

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
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 380);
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
  /**
   * Animate an element from a previously measured rectangle ("where it came
   * from") to its natural, current layout box ("where it belongs").
   */
  H.flipFromRect = function (el, fromRect, opts) {
    opts = opts || {};
    if (H.reduce || !el || !fromRect) return null;
    var last = el.getBoundingClientRect();
    if (!last.width || !last.height || !fromRect.width || !fromRect.height) return null;
    var dx = fromRect.left - last.left;
    var dy = fromRect.top - last.top;
    var sx = fromRect.width / last.width;
    var sy = fromRect.height / last.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return null;
    var keyframes = [
      { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: opts.fromOpacity == null ? 0.35 : opts.fromOpacity },
      { transformOrigin: '0 0', transform: 'translate(0px,0px) scale(1,1)', opacity: 1 }
    ];
    return el.animate(keyframes, {
      duration: opts.duration || 620,
      easing: opts.easing || 'cubic-bezier(.16,1,.3,1)',
      fill: 'none'
    });
  };

  /**
   * Animate an element from its current box back to a target rectangle
   * ("returns to where it came from"). Resolves when the animation ends.
   */
  H.flipToRect = function (el, toRect, opts) {
    opts = opts || {};
    if (H.reduce || !el || !toRect) return Promise.resolve();
    var first = el.getBoundingClientRect();
    if (!first.width || !first.height) return Promise.resolve();
    var dx = toRect.left - first.left;
    var dy = toRect.top - first.top;
    var sx = toRect.width / first.width;
    var sy = toRect.height / first.height;
    var anim = el.animate([
      { transformOrigin: '0 0', transform: 'translate(0px,0px) scale(1,1)', opacity: 1 },
      { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: opts.toOpacity == null ? 0.25 : opts.toOpacity }
    ], {
      duration: opts.duration || 460,
      easing: opts.easing || 'cubic-bezier(.5,0,.2,1)',
      fill: 'forwards'
    });
    return new Promise(function (resolve) {
      anim.onfinish = function () { resolve(); };
      anim.oncancel = function () { resolve(); };
    });
  };

  /** Re-layout morph for panels whose content changes (e.g. series card). */
  H.morphContent = function (panel, renderFn, opts) {
    opts = opts || {};
    var first = panel.getBoundingClientRect();
    var anims = panel.getAnimations ? panel.getAnimations() : [];
    anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    panel.style.minHeight = first.height + 'px';
    renderFn();
    var last = panel.getBoundingClientRect();
    panel.style.minHeight = last.height + 'px';
    panel.offsetHeight; /* reflow */
    panel.style.minHeight = '';
    if (H.reduce) return;
    var a = panel.animate([
      { opacity: 0.25, transform: 'translateY(14px) scale(.985)' },
      { opacity: 1, transform: 'none' }
    ], { duration: opts.duration || 520, easing: 'cubic-bezier(.16,1,.3,1)' });
    H.qsa('[data-stagger]', panel).forEach(function (el, i) {
      el.animate([
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 520, delay: 70 + i * 55, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
    return a;
  };

  /* --------------------------------------------------- Shared-element sheet */
  /**
   * A morphing modal: the panel grows out of the clicked trigger and, on
   * close, shrinks back into that same trigger.
   */
  H.sheet = {
    open: function (sheet, trigger) {
      if (!sheet || sheet.classList.contains('is-open')) return;
      sheet._trigger = trigger || document.activeElement;
      sheet.classList.add('is-open');
      sheet.removeAttribute('aria-hidden');
      document.documentElement.classList.add('no-scroll');
      var panel = H.qs('.sheet-panel', sheet);
      var rect = trigger ? trigger.getBoundingClientRect() : null;
      if (panel) {
        if (rect) H.flipFromRect(panel, rect, { duration: 640, fromOpacity: 0.5 });
        var focusable = H.qs('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', panel);
        if (focusable) setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) {} }, 60);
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
        if (trigger && trigger.isConnected && trigger.focus) { try { trigger.focus({ preventScroll: true }); } catch (e) {} }
        sheet.dispatchEvent(new CustomEvent('sheet:close'));
      };
      if (panel && trigger && trigger.isConnected && !H.reduce) {
        var tr = trigger.getBoundingClientRect();
        H.flipToRect(panel, tr, { duration: 420 }).then(finish);
      } else {
        finish();
      }
    }
  };

  /* ------------------------------------------------------------------- nav */
  H.initNav = function () {
    var nav = H.qs('.nav');
    if (nav) {
      var onScroll = function () {
        nav.classList.toggle('is-scrolled', window.scrollY > 12);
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
        if (instant || H.reduce) {
          pill.style.transition = 'none';
        } else {
          pill.style.transition = 'transform .55s cubic-bezier(.16,1,.3,1), width .55s cubic-bezier(.16,1,.3,1), opacity .3s';
        }
        pill.style.opacity = '1';
        pill.style.width = ar.width + 'px';
        pill.style.transform = 'translateX(' + left + 'px)';
        if (instant || H.reduce) { pill.offsetHeight; pill.style.transition = ''; }
      };
      var active = H.qs('.nav-links a.is-active') || links[0];
      var place = function () { if (active) move(active, true); };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
      place();
      setTimeout(place, 350);
      window.addEventListener('resize', place);
      links.forEach(function (a) {
        a.addEventListener('mouseenter', function () { move(a); });
        a.addEventListener('focus', function () { move(a); });
      });
      var wrap = links[0].parentNode;
      wrap.addEventListener('mouseleave', function () { if (active) move(active); });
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
  H.initReveal = function () {
    var els = H.qsa('[data-reveal]');
    if (!els.length) return;
    els.forEach(function (el) {
      var d = el.getAttribute('data-delay');
      if (d) el.style.setProperty('--d', (parseInt(d, 10) / 1000) + 's');
    });
    if (!('IntersectionObserver' in window) || H.reduce) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  };

  /* --------------------------------------------------------------- countup */
  H.initCountUp = function () {
    var els = H.qsa('[data-count]');
    if (!els.length) return;
    var run = function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      if (H.reduce) { el.textContent = target.toFixed(decimals); return; }
      var t0 = performance.now(), dur = 1500;
      var step = function (now) {
        var p = H.clamp((now - t0) / dur, 0, 1);
        var v = target * H.easeOutCubic(p);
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

  /* ---------------------------------------------------------- cursor & mag */
  H.initCursor = function () {
    var glow = H.qs('.cursor-glow');
    if (!glow || H.reduce) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty, raf = null;
    var loop = function () {
      x = H.lerp(x, tx, 0.12); y = H.lerp(y, ty, 0.12);
      glow.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(x - tx) > 0.4 || Math.abs(y - ty) > 0.4) raf = requestAnimationFrame(loop); else raf = null;
    };
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      document.body.classList.add('has-cursor');
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { document.body.classList.remove('has-cursor'); });
    H.qsa('[data-magnet]').forEach(function (el) {
      var strength = parseFloat(el.getAttribute('data-magnet') || '10');
      el.addEventListener('pointermove', function (e) {
        if (H.reduce) return;
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = 'translate(' + (dx * strength).toFixed(1) + 'px,' + (dy * strength * 0.7).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  };

  /* ------------------------------------------------------------- accordion */
  H.initAccordion = function () {
    H.qsa('.faq').forEach(function (faq) {
      var items = H.qsa('.faq-item', faq);
      items.forEach(function (item) {
        var q = H.qs('.faq-q', item);
        if (!q) return;
        q.setAttribute('aria-expanded', item.classList.contains('is-open') ? 'true' : 'false');
        q.addEventListener('click', function () {
          var willOpen = !item.classList.contains('is-open');
          items.forEach(function (o) {
            if (o === item) return;
            o.classList.remove('is-open');
            var oq = H.qs('.faq-q', o); if (oq) oq.setAttribute('aria-expanded', 'false');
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
          var prev = btn.getAttribute('data-label') || btn.textContent;
          btn.setAttribute('data-label', prev);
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
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && sheet.classList.contains('is-open')) H.sheet.close(sheet);
      });
      /* simple focus trap while open */
      sheet.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        var f = H.qsa('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', sheet).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    });
  };

  /* ---------------------------------------------------------------- boot */
  H.initCore = function () {
    document.documentElement.classList.add('js-anim');
    H.initNav();
    H.initProgress();
    H.initReveal();
    H.initCountUp();
    H.initCursor();
    H.initAccordion();
    H.initCopyButtons();
    H.initSheets();
    var y = H.qs('[data-year]');
    if (y) y.textContent = new Date().getFullYear();
    requestAnimationFrame(function () { document.body.classList.add('is-ready'); });
  };

  /* ------------------------------------------------------------------ glyphs
     Tiny inline SVG icons reused by HTML builders. String paths only. */
  H.icons = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 2v3"/><path d="M4.2 10.2l2.1 1.2"/><path d="M19.8 10.2l-2.1 1.2"/><path d="M2 22h20"/><path d="M12 7V5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H4l2.2-3.3A8 8 0 1 1 21 12z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/></svg>'
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', H.initCore);
  } else {
    H.initCore();
  }
})();
