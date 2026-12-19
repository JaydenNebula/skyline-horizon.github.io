/* ==========================================================================
   Horizon Code — model naming forge + series explorer
   The naming rules below are a faithful port of the app's brandMapper.js:
     Horizon-<Series>-<Params><Tier>[Tags]
   ========================================================================== */
(function () {
  'use strict';
  var H = window.HorizonUI;
  var F = window.HorizonForge = {};
  if (!H) return;

  var SERIES = window.HORIZON_SERIES || [];
  var TIERS = window.HORIZON_TIERS || [];

  var SERIES_RULES = [
    { pattern: /deepseek/i, series: 'Photon' },
    { pattern: /qwen/i, series: 'Nova' },
    { pattern: /llama/i, series: 'Titan' },
    { pattern: /mistral|mixtral/i, series: 'Vortex' },
    { pattern: /\bphi[-_]?\d/i, series: 'Eclipse' },
    { pattern: /\byi[-_]?\d/i, series: 'Aurora' }
  ];

  function fmtNum(n) { return Number.isInteger(n) ? String(n) : String(n).replace(/0+$/, '').replace(/\.$/, ''); }

  function parseParams(lower) {
    var m = lower.match(/(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)b/);
    if (m) {
      var total = parseFloat(m[1]) * parseFloat(m[2]);
      return { display: fmtNum(total) + 'B', billions: total, isMoE: true };
    }
    m = lower.match(/(\d+(?:\.\d+)?)b(?:-)?a(\d+(?:\.\d+)?)b/);
    if (m) {
      var b1 = parseFloat(m[1]);
      return { display: fmtNum(b1) + 'B', billions: b1, isMoE: true };
    }
    if (/\bmoe\b|mixture[-_]of[-_]experts/.test(lower)) {
      m = lower.match(/(\d+(?:\.\d+)?)b/);
      if (m) { var b2 = parseFloat(m[1]); return { display: fmtNum(b2) + 'B', billions: b2, isMoE: true }; }
    }
    m = lower.match(/(\d+(?:\.\d+)?)b(?![a-z0-9])/);
    if (m) {
      var b3 = parseFloat(m[1]);
      if (b3 * 2 % 1 !== 0) b3 = Math.round(b3);
      return { display: fmtNum(b3) + 'B', billions: b3, isMoE: false };
    }
    return null;
  }

  function pickTier(lower, params) {
    if (/(^|[^a-z0-9])q[45]([^0-9a-z]|$)|int4|int_4/.test(lower) || /(^|[^a-z0-9])q8([^0-9a-z]|$)|int8/.test(lower)) return 'Turbo';
    if (/(^|[^a-z0-9])q[23]([^0-9a-z]|$)/.test(lower)) return 'Lite';
    if (/fp32|f32|float32|fp16|f16|float16/.test(lower)) return 'Elite';
    var b = params ? params.billions : 0;
    var moe = params ? params.isMoE : false;
    return (moe || b >= 70) ? 'ProMax' : b >= 41 ? 'Ultra' : b >= 21 ? 'Max' : b >= 8 ? 'Pro' : b >= 3 ? 'Micro' : 'Nano';
  }

  function pickTags(lower) {
    var tags = [];
    if (/vision|vl\b|-v\b|multimodal|omni|image/.test(lower)) tags.push('Vision');
    if (/coder|code\b|coding/.test(lower)) tags.push('Coder');
    else if (/instruct|chat|\bit\b|sft|r1|reasoner/.test(lower)) tags.push('Instruct');
    return tags;
  }

  F.nameFor = function (filename) {
    var raw = String(filename || '').trim();
    var base = raw.replace(/\\/g, '/').split('/').pop();
    base = base.replace(/\.gguf(\.part)?$/i, '').replace(/\.(safetensors|bin)$/i, '').replace(/[_\s]+/g, '-');
    var lower = base.toLowerCase();
    var series = (SERIES_RULES.filter(function (r) { return r.pattern.test(base); })[0] || {}).series || 'Orion';
    var params = parseParams(lower) || { display: 'Core', billions: 0, isMoE: false };
    var tier = pickTier(lower, parseParams(lower));
    var tags = pickTags(lower);
    var display = ['Horizon', series, params.display, tier].concat(tags).join('-');
    return {
      input: raw, base: base, series: series, params: params, tier: tier, tags: tags,
      display: display, handle: display.toLowerCase()
    };
  };

  /* ------------------------------------------------------------------ forge UI */
  function typeInto(el, text, done) {
    if (H.reduce) { el.textContent = text; if (done) done(); return; }
    var i = 0;
    el.textContent = '';
    clearInterval(el._typeT);
    el._typeT = setInterval(function () {
      i += 1;
      el.textContent = text.slice(0, i);
      if (i >= text.length) { clearInterval(el._typeT); if (done) done(); }
    }, 22);
  }

  function renderForge(root, query) {
    var res = F.nameFor(query);
    var nameEl = H.qs('[data-forge-name]', root);
    var handleEl = H.qs('[data-forge-handle]', root);
    var steps = H.qsa('[data-fstep]', root);
    /* The tier ladder lives beside the forge panel (shared by its section),
       so the hit is resolved within the nearest section and falls back to the page. */
    var scope = (root.closest && (root.closest('.forge') || root.closest('section'))) || document;
    var ladder = H.qsa('[data-tier-list] [data-tier]', scope);
    if (!ladder.length) ladder = H.qsa('[data-tier]', document);
    if (!nameEl) return;
    var stepData = {
      series: res.series + (res.series === 'Orion' ? '（兜底系列）' : ''),
      params: res.params.display + (res.params.isMoE ? ' · MoE' : ''),
      tier: res.tier,
      tags: res.tags.length ? res.tags.join(' + ') : '—'
    };
    steps.forEach(function (s) { s.classList.remove('is-on'); });
    typeInto(nameEl, res.display, function () {
      if (handleEl) handleEl.textContent = 'model: ' + res.handle;
      var k = 0;
      var tick = setInterval(function () {
        if (k >= steps.length) { clearInterval(tick); return; }
        var s = steps[k];
        var key = s.getAttribute('data-fstep');
        var v = H.qs('.fv', s);
        if (v) v.textContent = stepData[key] || '';
        s.classList.add('is-on');
        k += 1;
      }, H.reduce ? 0 : 150);
    });
    if (!handleEl) return;
    handleEl.innerHTML = 'model: <b>' + res.handle + '</b>';
    ladder.forEach(function (c) { c.classList.toggle('is-hit', c.getAttribute('data-tier') === res.tier); });
    root._forgeResult = res;
  }

  function initForge() {
    H.qsa('[data-forge]').forEach(function (root) {
      var input = H.qs('[data-forge-input]', root);
      var go = H.qs('[data-forge-go]', root);
      var copyBtn = H.qs('[data-forge-copy]', root);
      if (!input || !go) return;
      var submit = function () {
        var v = input.value.trim() || input.getAttribute('placeholder') || 'qwen2.5-0.5b-instruct-q4_k_m.gguf';
        renderForge(root, v);
      };
      go.addEventListener('click', submit);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      var debounce = null;
      input.addEventListener('input', function () {
        clearTimeout(debounce);
        debounce = setTimeout(function () { if (input.value.trim().length >= 3) renderForge(root, input.value); }, 420);
      });
      H.qsa('[data-forge-example]', root).forEach(function (chip) {
        chip.addEventListener('click', function () {
          input.value = chip.getAttribute('data-forge-example');
          renderForge(root, input.value);
          input.focus();
        });
      });
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          var r = root._forgeResult || F.nameFor(input.value);
          H.copy(r.handle).then(function (ok) {
            if (!ok) { H.toast('复制失败，请手动选择文本'); return; }
            var old = copyBtn.textContent;
            copyBtn.textContent = '已复制 ✓';
            H.toast('已复制模型句柄：' + r.handle, 2600);
            setTimeout(function () { copyBtn.textContent = old; }, 1500);
          });
        });
      }
      renderForge(root, input.value || 'qwen2.5-0.5b-instruct-q4_k_m.gguf');
    });
  }

  /* ------------------------------------------------------------ series explorer */
  function renderSeriesDetail(card, s, idx) {
    var ruleSrc = s.samples[0];
    var ruleOut = F.nameFor(ruleSrc).display;
    var html = '' +
      '<div class="sc-top">' +
        '<div><div class="sc-kicker">SERIES ' + String(idx + 1).padStart(2, '0') + ' / ' + String(SERIES.length).padStart(2, '0') + ' · 映射 ' + s.family + '</div>' +
        '<div class="sc-name">' + s.id + '<small>Horizon-' + s.id + '</small></div></div>' +
        '<div class="sc-glyph" style="--bg-orb:' + s.orb + ';--orb:' + s.glow.replace('radial-gradient', 'radial-gradient') + '">' + '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="15"/><path d="M24 9v12"/><path d="M24 27l-7 8"/><path d="M24 27l7 8"/></svg>' + '</div>' +
      '</div>' +
      '<p class="sc-desc">' + s.desc + '</p>' +
      '<div class="sc-rule">' + ruleSrc + ' &nbsp;→&nbsp; <b>' + ruleOut + '</b></div>' +
      '<div class="sc-samples">' + s.samples.map(function (src) {
        var r = F.nameFor(src);
        return '<div class="sc-sample" data-stagger><div class="src">' + src + '</div><div class="dst">' + r.display + '</div></div>';
      }).join('') + '</div>' +
      '<div class="sc-foot">' + s.samples.map(function (src) { return F.nameFor(src); }).map(function (r) {
        return '<span class="sc-chip' + (r.tier === 'Turbo' ? ' hot' : '') + '">' + r.params.display + ' · ' + r.tier + (r.tags.length ? ' · ' + r.tags.join('/') : '') + '</span>';
      }).join('') + '</div>';
    card.style.setProperty('--glow', s.glow);
    card.innerHTML = html;
  }

  function initSeries() {
    H.qsa('[data-series-root]').forEach(function (root) {
      var tabs = H.qsa('.series-tab', root);
      var card = H.qs('.series-card', root);
      if (!tabs.length || !card) return;
      var current = 0;
      var select = function (i, focus) {
        if (i === current && card.innerHTML) return;
        var prev = current;
        current = i;
        tabs.forEach(function (t, k) {
          t.classList.toggle('is-active', k === i);
          t.setAttribute('aria-selected', k === i ? 'true' : 'false');
          t.tabIndex = k === i ? 0 : -1;
        });
        var s = SERIES[i];
        H.morphContent(card, function () { renderSeriesDetail(card, s, i); });
        if (focus) tabs[i].focus();
        /* subtle directional hint: card enters from the side of the movement */
        if (!H.reduce) {
          var dir = i > prev ? 26 : -26;
          card.animate([
            { transform: 'translateX(' + dir + 'px)', opacity: .4 },
            { transform: 'none', opacity: 1 }
          ], { duration: 560, easing: 'cubic-bezier(.16,1,.3,1)' });
        }
      };
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { select(i); });
        t.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % tabs.length, true); }
          if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); select((i - 1 + tabs.length) % tabs.length, true); }
        });
      });
      select(0);
    });

    H.qsa('[data-series-mini]').forEach(function (box) {
      box.innerHTML = SERIES.map(function (s, i) {
        var ex = F.nameFor(s.samples[0]);
        return '<div class="sm" data-reveal data-delay="' + (i * 45) + '">' +
          '<div class="sm-h"><span class="sm-o" style="--bg-orb:' + s.orb + '"></span>Horizon-' + s.id + '</div>' +
          '<div class="sm-b">' + s.family + ' · 例：' + ex.display + '</div>' +
          '<div class="sm-e">' + s.desc.split('。')[0] + '。</div>' +
        '</div>';
      }).join('');
      /* newly injected nodes may still be above the fold */
      H.qsa('[data-reveal]', box).forEach(function (el) { el.classList.add('is-in'); });
    });
  }

  function initTierLadder() {
    H.qsa('[data-tier-list]').forEach(function (box) {
      box.innerHTML = TIERS.map(function (t) {
        return '<span class="tier-chip" data-tier="' + t.id + '" title="' + t.rule + '">' + t.id + '</span>';
      }).join('');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTierLadder();
    initForge();
    initSeries();
  });
})();
