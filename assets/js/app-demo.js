/* ==========================================================================
   Horizon Code — interactive product window (explorer, Horizon Models, Chat)
   ========================================================================== */
(function () {
  'use strict';
  var H = window.HorizonUI;
  if (!H) return;
  var SERIES = window.HORIZON_SERIES || [];
  var FILES = window.HORIZON_FILES || {};
  var MARKET = (window.HORIZON_MARKET || []).map(function (m) {
    var res = window.HorizonForge ? window.HorizonForge.nameFor(m.id) : { display: m.id, series: 'Orion', params: { display: '—' } };
    return {
      id: m.id, brandName: res.display, series: res.series, params: res.params.display,
      downloads: m.downloads, tags: m.tags, state: 'idle', progress: 0
    };
  });

  /* ======================================================================
     2. Interactive Horizon Code window
     ====================================================================== */
  function initWindow() {
    var win = H.qs('[data-win]');
    if (!win) return;
    var state = {
      view: 'explorer', file: 'aurora-notes/src/horizon.ts', termOpen: false,
      busyModel: null, models: MARKET.map(function (m) { return Object.assign({}, m); }),
      selectedModel: window.HORIZON.modelName, chatBusy: false, filter: 'All', query: ''
    };

    var acts = H.qsa('.act[data-view]', win);
    var views = H.qsa('.view', win);
    var sideTitle = H.qs('[data-side-title]', win);
    var term = H.qs('[data-term]', win);
    var modelBtn = H.qs('[data-status-model]', win);
    var modelDot = H.qs('[data-status-dot]', win);
    var modelTxt = H.qs('[data-status-name]', win);
    var registry = H.qs('[data-registry-state]', win);

    /* ---------- view switching ---------- */
    var titles = { explorer: '资源管理器 · AURORA-NOTES', market: '资源管理器 · HORIZON MODELS', chat: '资源管理器 · HORIZON CHAT' };
    function setView(v, opts) {
      opts = opts || {};
      state.view = v;
      acts.forEach(function (a) {
        var on = a.getAttribute('data-view') === v;
        a.classList.toggle('is-active', on);
        a.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      views.forEach(function (el) { el.classList.toggle('is-active', el.getAttribute('data-panel') === v); });
      if (sideTitle) sideTitle.textContent = titles[v] || '资源管理器';
      if (v === 'market' && !win._marketRendered) { win._marketRendered = true; renderMarket(); }
      if (v === 'chat' && !win._chatRendered) { win._chatRendered = true; initChat(); }
      if (!opts.keepTour && !win._tourDriven) syncTourToView(v);
    }
    acts.forEach(function (a) {
      a.addEventListener('click', function () {
        var v = a.getAttribute('data-view');
        if (v) setView(v);
      });
    });

    /* ---------- terminal ---------- */
    var termBody = H.qs('[data-term-body]', win);
    function toggleTerm(force) {
      state.termOpen = typeof force === 'boolean' ? force : !state.termOpen;
      if (term) term.classList.toggle('is-collapsed', !state.termOpen);
      var tb = H.qs('.act[data-toggle-term]', win);
      if (tb) tb.classList.toggle('is-active', state.termOpen);
      if (termBody) termBody.scrollTop = termBody.scrollHeight;
    }
    H.qsa('[data-toggle-term]', win).forEach(function (b) {
      b.addEventListener('click', function () { toggleTerm(); });
    });
    if (termBody) {
      termBody.innerHTML =
        '<div><span class="tp">➜</span> <span class="tc">aurora-notes</span> git:(<span class="tc">main</span>) npm run dev</div>' +
        '<div><span class="td">  VITE v6.0.7  ready in 412 ms</span></div>' +
        '<div><span class="td">  ➜  Local:   http://localhost:5173/</span></div>' +
        '<div><span class="tp">➜</span> <span class="tc">aurora-notes</span> git:(<span class="tc">main</span>) <span class="caret"></span></div>';
    }

    /* ---------- editor ---------- */
    function esc(s) { return s.replace(/[&<>]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]; }); }
    function hlTs(line) {
      var re = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`)|\b(const|let|var|export|import|from|function|async|await|return|new|if|else|for|while|class|extends|private|public|interface|type|void|null|true|false|enum|string|number)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\()/g;
      var out = '', last = 0, m;
      while ((m = re.exec(line))) {
        out += esc(line.slice(last, m.index));
        var tok = m[0];
        if (m[1]) out += '<span class="tok-c">' + esc(tok) + '</span>';
        else if (m[2]) out += '<span class="tok-s">' + esc(tok) + '</span>';
        else if (m[3]) out += '<span class="tok-k">' + esc(tok) + '</span>';
        else if (m[4]) out += '<span class="tok-n">' + esc(tok) + '</span>';
        else if (m[5]) out += (/^(fetch|console|JSON|String|Number|Set|Math|Object)$/.test(tok) ? '<span class="tok-t">' + esc(tok) + '</span>' : '<span class="tok-f">' + esc(tok) + '</span>');
        else out += esc(tok);
        last = m.index + tok.length;
      }
      return out + esc(line.slice(last));
    }
    function hlJson(line) {
      var t = esc(line);
      t = t.replace(/(&quot;|")([^"&]+)(&quot;|")(\s*:)?/g, function (mm, q1, body, q2, colon) {
        return colon ? '<span class="tok-f">"' + body + '"</span>' + colon : '<span class="tok-s">"' + body + '"</span>';
      });
      t = t.replace(/\b(true|false|null)\b/g, '<span class="tok-k">$1</span>');
      t = t.replace(/(:\s*)(\d+(?:\.\d+)?)/g, '$1<span class="tok-n">$2</span>');
      return t;
    }
    function hlMd(line) {
      if (/^#/.test(line)) return '<span class="tok-k">' + esc(line) + '</span>';
      if (/^>/.test(line)) return '<span class="tok-c">' + esc(line) + '</span>';
      var t = esc(line);
      t = t.replace(/`([^`]+)`/g, '<span class="tok-s">`$1`</span>');
      t = t.replace(/\*\*([^*]+)\*\*/g, '<span class="tok-k">**$1**</span>');
      t = t.replace(/^(-\s)/, '<span class="tok-f">$1</span>');
      return t;
    }
    function renderFile(path, animate) {
      var f = FILES[path];
      if (!f) return;
      state.file = path;
      var codeEl = H.qs('[data-code]', win);
      var crumb = H.qs('[data-crumb]', win);
      if (!codeEl) return;
      var hl = f.lang === 'json' ? hlJson : f.lang === 'md' ? hlMd : hlTs;
      var lines = f.code.map(function (ln, i) {
        return '<div class="cl"><span class="ln">' + (i + 1) + '</span><span class="cd">' + (hl(ln) || ' ') + (i === f.code.length - 1 ? '<span class="caret"></span>' : '') + '</span></div>';
      }).join('');
      codeEl.innerHTML = lines;
      if (crumb) crumb.innerHTML = '<span>aurora-notes</span><span>›</span>' + path.split('/').slice(1).map(function (p) { return '<span>' + p + '</span>'; }).join('<span>›</span>');
      H.qsa('.etab', win).forEach(function (tb) { tb.classList.toggle('is-active', tb.getAttribute('data-file') === path); });
      H.qsa('.tree-item[data-file]', win).forEach(function (ti) { ti.classList.toggle('is-active', ti.getAttribute('data-file') === path); });
      if (codeEl.animate && !H.reduce && animate) {
        codeEl.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    }
    H.qsa('[data-file]', win).forEach(function (b) {
      b.addEventListener('click', function () { renderFile(b.getAttribute('data-file'), true); if (window.innerWidth > 760) { /* keep view */ } });
    });
    var fold = H.qs('[data-folder-toggle]', win);
    if (fold) fold.addEventListener('click', function () { fold.parentNode.classList.toggle('is-collapsed'); });
    renderFile(state.file, false);

    /* ---------- model marketplace ---------- */
    var marketList = H.qs('[data-market-list]', win);
    var marketSearch = H.qs('[data-market-search]', win);
    var marketFilter = H.qs('[data-market-filter]', win);
    function fmtCount(n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n); }
    function filteredModels() {
      var q = state.query.toLowerCase();
      return state.models.filter(function (m) {
        return (state.filter === 'All' || m.series === state.filter) && (!q || m.brandName.toLowerCase().indexOf(q) !== -1 || m.id.toLowerCase().indexOf(q) !== -1);
      }).slice(0, 40);
    }
    function renderMarket() {
      if (!marketList) return;
      var list = filteredModels();
      if (!list.length) {
        marketList.innerHTML = '<div class="market-empty">没有匹配的模型（离线下将只显示本地模型）。<br>试试搜索 qwen · llama · mixtral，或切换系列。</div>';
        return;
      }
      marketList.innerHTML = list.map(function (m) {
        var idx = state.models.indexOf(m);
        var ready = m.state === 'ready';
        var busy = m.state === 'busy';
        return '<div class="mcard' + (ready ? ' is-ready' : '') + (busy ? ' is-busy' : '') + '" data-mcard="' + idx + '">' +
          '<div class="mcard-title"><span class="ready-dot"></span>' + m.brandName + '</div>' +
          '<div class="mcard-meta">' + m.series + ' · ' + m.params + ' · ↓' + fmtCount(m.downloads) + '</div>' +
          '<div class="mcard-tags">' + m.tags.slice(0, 4).map(function (tg) { return '<span class="mtag">' + tg + '</span>'; }).join('') + '</div>' +
          '<button class="mcard-btn" data-download="' + idx + '"' + (busy ? ' disabled' : '') + '>' + (ready ? '已就绪 ✓' : busy ? '下载中 ' + Math.round(m.progress) + '%' : '下载') + '</button>' +
          '<div class="mprog"><i style="width:' + m.progress + '%"></i></div>' +
        '</div>';
      }).join('');
    }
    function updateCard(m) {
      var idx = state.models.indexOf(m);
      var card = H.qs('[data-mcard="' + idx + '"]', marketList);
      if (!card) { return; }
      var btn = H.qs('[data-download]', card);
      var bar = H.qs('.mprog i', card);
      card.classList.toggle('is-ready', m.state === 'ready');
      card.classList.toggle('is-busy', m.state === 'busy');
      if (bar) bar.style.width = m.progress + '%';
      if (btn) {
        btn.disabled = m.state === 'busy';
        btn.textContent = m.state === 'ready' ? '已就绪 ✓' : m.state === 'busy' ? '下载中 ' + Math.round(m.progress) + '%' : '下载';
      }
    }
    function setStatusModel(name, ready) {
      state.selectedModel = name;
      if (modelTxt) modelTxt.textContent = name;
      if (modelDot) {
        modelDot.classList.toggle('ready', !!ready);
        modelDot.classList.remove('busy');
      }
      if (registry) registry.textContent = ready ? 'model-registry.json · ready' : 'model-registry.json · loading';
    }
    function download(m) {
      if (m.state === 'ready') { H.toast(m.brandName + ' 已经在本地就绪'); setStatusModel(m.brandName, true); return; }
      if (m.state === 'busy' || state.busyModel) { H.toast('一次只演示一个模型的下载进度'); return; }
      m.state = 'busy'; m.progress = 0; state.busyModel = m;
      setStatusModel(m.brandName, false);
      if (modelDot) { modelDot.classList.remove('ready'); modelDot.classList.add('busy'); }
      updateCard(m);
      H.toast('开始下载 ' + m.brandName + '（Q4_K_M · 演示进度）', 2200);
      var t0 = performance.now(), dur = 2400 + Math.random() * 600;
      function tick(now) {
        var p = H.clamp((now - t0) / dur, 0, 1);
        m.progress = Math.round(p * 100);
        updateCard(m);
        if (p < 1) { requestAnimationFrame(tick); return; }
        m.state = 'ready'; m.progress = 100; state.busyModel = null;
        updateCard(m);
        setStatusModel(m.brandName, true);
        H.toast(m.brandName + ' downloaded — auto-loading in background.', 3200);
      }
      requestAnimationFrame(tick);
    }
    if (marketList) {
      marketList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-download]');
        if (!btn) return;
        download(state.models[parseInt(btn.getAttribute('data-download'), 10)]);
      });
    }
    function applyMarketFilter() {
      state.query = marketSearch ? marketSearch.value.trim() : '';
      state.filter = marketFilter ? marketFilter.value : 'All';
      renderMarket();
    }
    if (marketSearch) marketSearch.addEventListener('input', applyMarketFilter);
    if (marketFilter) marketFilter.addEventListener('change', applyMarketFilter);

    /* ---------- Horizon Chat with simulated tool calls ---------- */
    var chatLog = H.qs('[data-chat-log]', win);
    var chatInput = H.qs('[data-chat-input]', win);
    var chatSend = H.qs('[data-chat-send]', win);
    var chatChips = H.qs('[data-chat-chips]', win);
    var SCRIPTS = window.HORIZON_CHAT || [];

    function bubble(role, text) {
      var el = document.createElement('div');
      el.className = 'bubble ' + role;
      el.textContent = text;
      chatLog.appendChild(el);
      chatLog.scrollTop = chatLog.scrollHeight;
      return el;
    }
    function sleep(ms) { return H.reduce ? Promise.resolve() : new Promise(function (r) { setTimeout(r, ms); }); }
    function typeBubble(el, text, done) {
      if (H.reduce) { el.textContent = text; if (done) done(); return; }
      var i = 0;
      el.classList.remove('pending');
      el.textContent = '';
      var iv = setInterval(function () {
        i += 2;
        el.textContent = text.slice(0, i);
        chatLog.scrollTop = chatLog.scrollHeight;
        if (i >= text.length) { clearInterval(iv); if (done) done(); }
      }, 18);
    }
    function appendTerminal(cmd, out) {
      toggleTerm(true);
      if (!termBody) return;
      var line1 = document.createElement('div');
      line1.innerHTML = '<span class="tp">➜</span> <span class="tc">aurora-notes</span> git:(<span class="tc">main</span>) ' + esc(cmd);
      var line2 = document.createElement('div');
      line2.innerHTML = '<span class="td">' + esc(out) + '</span>';
      var last = termBody.lastElementChild;
      if (last) {
        var caret = H.qs('.caret', last);
        if (caret) last.innerHTML = '<span class="tp">➜</span> <span class="tc">aurora-notes</span> git:(<span class="tc">main</span>) ';
        termBody.appendChild(line1); termBody.appendChild(line2);
        var n = document.createElement('div');
        n.innerHTML = '<span class="tp">➜</span> <span class="tc">aurora-notes</span> git:(<span class="tc">main</span>) <span class="caret"></span>';
        termBody.appendChild(n);
      } else {
        termBody.appendChild(line1); termBody.appendChild(line2);
      }
      termBody.scrollTop = termBody.scrollHeight;
    }
    async function runChat(text) {
      if (state.chatBusy || !text) return;
      if (!chatLog) return;
      state.chatBusy = true;
      if (chatSend) chatSend.disabled = true;
      bubble('user', text);
      var script = SCRIPTS.filter(function (s) { return s.ask === text; })[0];
      var pending = bubble('assistant pending', '…');
      await sleep(480);
      pending.remove();
      if (script) {
        for (var i = 0; i < script.tools.length; i++) {
          var tl = script.tools[i];
          var tb = bubble('tool', tl.name + ' → ' + tl.out);
          if (tl.name === 'run_terminal_command') {
            var cmd = '';
            try { cmd = JSON.parse(tl.args).command; } catch (e) { cmd = 'npm ls --depth=0'; }
            appendTerminal(cmd, 'marked@15.0.0  nanoid@5.0.7  vite@6.0.7');
            tb.textContent = tl.name + ' → ' + cmd;
          }
          chatLog.scrollTop = chatLog.scrollHeight;
          await sleep(520);
        }
        var fin = bubble('assistant', '');
        await sleep(120);
        typeBubble(fin, script.answer, function () { state.chatBusy = false; if (chatSend) chatSend.disabled = false; });
      } else {
        bubble('tool', 'search_code → 0 matches (演示)');
        await sleep(420);
        var fin2 = bubble('assistant', '');
        typeBubble(fin2, '这是前端演示窗，回答为模拟内容。真实使用时，Horizon Chat 会把问题发给 127.0.0.1:11434 上的本地模型，并按需调用 read_file、write_edit、run_terminal_command、search_code。', function () { state.chatBusy = false; if (chatSend) chatSend.disabled = false; });
      }
    }
    function initChat() {
      if (!chatLog) return;
      chatLog.innerHTML = '';
      bubble('assistant', 'Horizon Chat ready. Local model will be used automatically.');
      if (chatChips) {
        chatChips.innerHTML = SCRIPTS.map(function (s, i) {
          return '<button class="chat-chip" type="button" data-chat-preset="' + i + '">' + s.ask.slice(0, 18) + (s.ask.length > 18 ? '…' : '') + '</button>';
        }).join('');
        chatChips.addEventListener('click', function (e) {
          var b = e.target.closest('[data-chat-preset]');
          if (!b) return;
          runChat(SCRIPTS[parseInt(b.getAttribute('data-chat-preset'), 10)].ask);
        });
      }
      function submit() {
        var v = chatInput.value.trim();
        if (!v) return;
        chatInput.value = '';
        runChat(v);
      }
      if (chatSend) chatSend.addEventListener('click', submit);
      if (chatInput) {
        chatInput.addEventListener('input', function () { chatInput.style.height = 'auto'; chatInput.style.height = Math.min(96, chatInput.scrollHeight) + 'px'; });
        chatInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
        });
      }
    }

    /* ---------- tour ---------- */
    var tour = {
      idx: 0, driven: false,
      steps: [
        { view: 'explorer', target: '[data-panel="explorer"]', text: '资源管理器里是一个本地笔记项目 aurora-notes。点开 src/horizon.ts，看它如何连接内置运行时。' },
        { view: 'market', target: '[data-panel="market"]', text: '需要更强的模型时，在 Horizon Models 里搜索并下载 Q4 GGUF；文件落盘后自动注册，状态栏立刻可以切换。' },
        { view: 'chat', target: '[data-panel="chat"]', text: 'Horizon Chat 不只是聊天：点一个预设问题，它会自动调用 search_code、read_file、write_edit 和终端命令，再把结果写成回答。' },
        { view: 'chat', target: '[data-status-model]', text: '状态栏实时显示运行时与当前模型。模型只是工具的一部分 —— 点击模型名即可回到市场切换。' }
      ]
    };
    var tourStepEl = H.qs('[data-tour-step]', win.parentNode) || H.qs('[data-tour-step]');
    var tourTextEl = H.qs('[data-tour-text]', document);
    var tourPrev = H.qs('[data-tour-prev]', document);
    var tourNext = H.qs('[data-tour-next]', document);
    var ring = H.qs('.tour-ring', win);
    var ringRect = null;

    function ringMove(instant) {
      if (!ring) return;
      var step = tour.steps[tour.idx];
      var target = step ? H.qs(step.target, win) : null;
      if (!target) { ring.style.opacity = '0'; return; }
      var wr = win.getBoundingClientRect();
      var r = target.getBoundingClientRect();
      var next = { left: r.left - wr.left - 6, top: r.top - wr.top - 6, width: r.width + 12, height: r.height + 12 };
      var apply = function () {
        ring.style.left = next.left + 'px'; ring.style.top = next.top + 'px';
        ring.style.width = next.width + 'px'; ring.style.height = next.height + 'px';
        ring.style.opacity = '1';
      };
      var anims = ring.getAnimations ? ring.getAnimations() : [];
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
      if (instant || H.reduce || !ringRect) { apply(); ringRect = next; return; }
      /* FLIP the highlight ring from its previous target to the new one and back */
      apply();
      var dx = ringRect.left - next.left, dy = ringRect.top - next.top;
      var sx = ringRect.width / next.width, sy = ringRect.height / next.height;
      ringRect = next;
      ring.animate([
        { transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: .45 },
        { transformOrigin: '0 0', transform: 'none', opacity: 1 }
      ], { duration: 500, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
    function renderTour(dir) {
      var s = tour.steps[tour.idx];
      var n = tour.steps.length;
      if (tourStepEl) H.swapText(tourStepEl, '0' + (tour.idx + 1) + ' / 0' + n, dir == null ? 1 : dir);
      if (tourTextEl) H.swapText(tourTextEl, s.text, dir == null ? 1 : dir);
      if (tourPrev) tourPrev.disabled = tour.idx === 0;
      if (tourNext) tourNext.textContent = tour.idx === tour.steps.length - 1 ? '完成 ✓' : '下一步 →';
    }
    function gotoStep(i, fromUser) {
      var prev = tour.idx;
      tour.idx = H.clamp(i, 0, tour.steps.length - 1);
      if (tour.idx === prev) return;
      if (fromUser) { tour.driven = true; win._tourDriven = true; }
      var s = tour.steps[tour.idx];
      setView(s.view, { keepTour: true });
      renderTour(tour.idx > prev ? 1 : -1);
      requestAnimationFrame(function () { ringMove(false); });
    }
    function syncTourToView(v) {
      for (var i = 0; i < tour.steps.length; i++) {
        if (tour.steps[i].view === v) {
          var prev = tour.idx;
          tour.idx = i;
          renderTour(i === prev ? 0 : (i > prev ? 1 : -1));
          requestAnimationFrame(function () { ringMove(false); });
          return;
        }
      }
    }
    if (tourNext) tourNext.addEventListener('click', function () {
      if (tour.idx === tour.steps.length - 1) {
        win._tourDriven = false; tour.driven = false; tour.idx = 0;
        if (ring) ring.style.opacity = '0';
        setView('explorer', { keepTour: true });
        renderTour(-1);
        H.toast('导览完成，现在可以自由点按整个窗口体验');
        return;
      }
      gotoStep(tour.idx + 1, true);
    });
    if (tourPrev) tourPrev.addEventListener('click', function () { gotoStep(tour.idx - 1, true); });
    if (modelBtn) modelBtn.addEventListener('click', function () { win._tourDriven = false; setView('market'); });

    window.addEventListener('resize', function () { if (ring && ring.style.opacity === '1') ringMove(true); });
    renderTour(0);
    setView('explorer', { keepTour: true });
    requestAnimationFrame(function () { ringMove(true); });
    /* update ring when surrounding layout settles (fonts, reveal transitions) */
    setTimeout(function () { ringMove(true); }, 900);
    window.addEventListener('scroll', function () { if (ring && ring.style.opacity === '1') ringMove(true); }, { passive: true });
  }

  /* ====================================================================== */
  document.addEventListener('DOMContentLoaded', function () {
    initWindow();
  });
})();
