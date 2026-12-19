/* ==========================================================================
   Horizon Code — model API playground (front-end simulation)
   Shows exactly how the bundled local runtime is called:
     GET  /api/tags · POST /api/chat · POST /api/generate · POST /v1/chat/completions
   ========================================================================== */
(function () {
  'use strict';
  var H = window.HorizonUI;
  if (!H) return;
  var MODEL = 'horizon-nova-0.5b-turbo-instruct';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function answerFor(prompt, kind) {
    var p = (prompt || '').trim();
    var low = p.toLowerCase();
    var code = null, text;
    if (/防抖|debounce/.test(low)) {
      code = 'function debounce(fn, wait = 300) {\n  let timer = null;\n  return (...args) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn.apply(null, args), wait);\n  };\n}';
      text = '下面是一个不依赖任何库的防抖函数：';
    } else if (/快排|quick\s*sort|排序/.test(low)) {
      code = 'function quickSort(arr) {\n  if (arr.length <= 1) return arr;\n  const [pivot, ...rest] = arr;\n  return [\n    ...quickSort(rest.filter((n) => n < pivot)),\n    pivot,\n    ...quickSort(rest.filter((n) => n >= pivot)),\n  ];\n}';
      text = '快速排序的分区写法如下，平均时间复杂度 O(n log n)：';
    } else if (/介绍|是什么|horizon/.test(low)) {
      text = 'Horizon Code 是一款本地优先的 AI 代码编辑器：它随包内置 Ollama 运行时与 Horizon-Nova-0.5B-Turbo-Instruct 随行模型，安装后即可在 127.0.0.1:11434 上离线完成对话、补全与工具调用。';
    } else if (!p) {
      text = '（空提示）你可以先写一句问题，再点击发送。';
    } else {
      text = '已收到：「' + (p.length > 56 ? p.slice(0, 56) + '…' : p) + '」。在真实环境中，这段回答由本机 127.0.0.1:11434 上的 ' + MODEL + ' 生成；当前页面展示的是前端模拟响应，用于说明返回结构。';
    }
    if (kind === 'generate') return code ? text + '\n\n' + code : text;
    return code ? text + '\n\n' + code : text;
  }

  function buildBody(ep, lang, prompt) {
    prompt = prompt || '用一句话介绍 Horizon Code';
    var escP = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); };
    if (ep === 'tags') {
      if (lang === 'curl') return 'curl http://127.0.0.1:11434/api/tags';
      if (lang === 'py') return 'import requests\n\nr = requests.get("http://127.0.0.1:11434/api/tags")\nfor m in r.json()["models"]:\n    print(m["name"], m["size"])';
      return "const res = await fetch('http://127.0.0.1:11434/api/tags');\nconst { models } = await res.json();\nconsole.log(models.map((m) => m.name));";
    }
    var path = ep === 'chat' ? '/api/chat' : ep === 'generate' ? '/api/generate' : '/v1/chat/completions';
    var bodyObj;
    if (ep === 'generate') bodyObj = { model: MODEL, prompt: prompt, stream: false };
    else bodyObj = { model: MODEL, messages: [{ role: 'user', content: prompt }], stream: false };
    if (lang === 'curl') {
      return 'curl http://127.0.0.1:11434' + path + ' \\\n  -H "Content-Type: application/json" \\\n  -d \'' + JSON.stringify(bodyObj, null, 2) + '\'';
    }
    if (lang === 'py') {
      if (ep === 'openai') {
        return 'from openai import OpenAI\n\nclient = OpenAI(\n    base_url="http://127.0.0.1:11434/v1",\n    api_key="ollama",  # 本地运行时不校验该值\n)\nreply = client.chat.completions.create(\n    model="' + MODEL + '",\n    messages=[{"role": "user", "content": "' + escP(prompt) + '"}],\n)\nprint(reply.choices[0].message.content)';
      }
      if (ep === 'generate') {
        return 'import requests\n\nr = requests.post("http://127.0.0.1:11434/api/generate", json={\n    "model": "' + MODEL + '",\n    "prompt": "' + escP(prompt) + '",\n    "stream": False,\n})\nprint(r.json()["response"])';
      }
      return 'import requests\n\nr = requests.post("http://127.0.0.1:11434/api/chat", json={\n    "model": "' + MODEL + '",\n    "messages": [{"role": "user", "content": "' + escP(prompt) + '"}],\n    "stream": False,\n})\nprint(r.json()["message"]["content"])';
    }
    if (ep === 'openai') {
      return "import OpenAI from 'openai';\n\nconst client = new OpenAI({\n  baseURL: 'http://127.0.0.1:11434/v1',\n  apiKey: 'ollama', // 本地运行时不校验该值\n});\nconst reply = await client.chat.completions.create({\n  model: '" + MODEL + "',\n  messages: [{ role: 'user', content: " + JSON.stringify(prompt) + " }],\n});\nconsole.log(reply.choices[0].message.content);";
    }
    if (ep === 'generate') {
      return "const res = await fetch('http://127.0.0.1:11434/api/generate', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({\n    model: '" + MODEL + "',\n    prompt: " + JSON.stringify(prompt) + ",\n    stream: false,\n  }),\n});\nconsole.log((await res.json()).response);";
    }
    return "const res = await fetch('http://127.0.0.1:11434/api/chat', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({\n    model: '" + MODEL + "',\n    messages: [{ role: 'user', content: " + JSON.stringify(prompt) + " }],\n    stream: false,\n  }),\n});\nconst data = await res.json();\nconsole.log(data.message.content);";
  }

  function responseFor(ep, prompt) {
    var now = new Date().toISOString();
    var ans = answerFor(prompt, ep);
    if (ep === 'tags') {
      return JSON.stringify({
        models: [{
          name: MODEL, model: MODEL, size: 491400032,
          details: { parent_model: '', format: 'gguf', family: 'qwen2', families: ['qwen2'], parameter_size: '494.03M', quantization_level: 'Q4_K_M' }
        }]
      }, null, 2);
    }
    if (ep === 'openai') {
      return JSON.stringify({
        id: 'chatcmpl-' + Math.random().toString(36).slice(2, 14),
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: MODEL,
        choices: [{ index: 0, message: { role: 'assistant', content: ans }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 28 + Math.round(prompt.length * 0.6), completion_tokens: Math.round(ans.length * 0.7), total_tokens: 28 + Math.round(prompt.length * 0.6) + Math.round(ans.length * 0.7) }
      }, null, 2);
    }
    if (ep === 'generate') {
      return JSON.stringify({ model: MODEL, created_at: now, response: ans, done: true, done_reason: 'stop', total_duration: 1842300912, load_duration: 21412000, prompt_eval_count: 18, eval_count: Math.round(ans.length * 0.7) }, null, 2);
    }
    return JSON.stringify({ model: MODEL, created_at: now, message: { role: 'assistant', content: ans }, done: true, done_reason: 'stop', total_duration: 1842300912, load_duration: 21412000, prompt_eval_count: 24, eval_count: Math.round(ans.length * 0.7) }, null, 2);
  }

  function initRoot(root) {
    var state = { ep: root.getAttribute('data-default-ep') || 'chat', lang: 'curl' };
    var promptEl = H.qs('[data-pg-prompt]', root);
    var out = H.qs('[data-pg-out]', root);
    var status = H.qs('[data-pg-status]', root);
    var send = H.qs('[data-pg-send]', root);
    var code = H.qs('[data-pg-code]', root);
    var copyBtn = H.qs('[data-pg-copy]', root);
    var epChips = H.qsa('[data-ep]', root);
    var langTabs = H.qsa('[data-lang]', root);
    var timer = null;

    function currentPrompt() {
      var v = promptEl ? promptEl.value.trim() : '';
      return v || (promptEl ? promptEl.placeholder : '') || '用一句话介绍 Horizon Code';
    }
    function refreshCode() {
      var p = currentPrompt();
      if (code) {
        code.textContent = buildBody(state.ep, state.lang, state.ep === 'tags' ? '' : p);
        code.className = 'lang-' + state.lang;
      }
    }
    function setEndpoint(ep) {
      state.ep = ep;
      epChips.forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-ep') === ep); c.setAttribute('aria-pressed', c.getAttribute('data-ep') === ep ? 'true' : 'false'); });
      if (promptEl) {
        var noBody = ep === 'tags';
        promptEl.disabled = noBody;
        promptEl.style.opacity = noBody ? '.5' : '1';
      }
      refreshCode();
    }
    function setLang(lang) {
      state.lang = lang;
      langTabs.forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-lang') === lang); t.setAttribute('aria-selected', t.getAttribute('data-lang') === lang ? 'true' : 'false'); });
      refreshCode();
    }
    function streamOut(text) {
      if (!out) return;
      clearInterval(timer);
      out.textContent = '';
      if (status) status.textContent = '● 200 OK · 模拟响应';
      if (H.reduce) { out.textContent = text; if (send) send.disabled = false; return; }
      if (send) send.disabled = true;
      var i = 0;
      var step = Math.max(1, Math.round(text.length / 150));
      timer = setInterval(function () {
        i += step;
        out.textContent = text.slice(0, i);
        out.scrollTop = out.scrollHeight;
        if (i >= text.length) {
          clearInterval(timer);
          if (send) send.disabled = false;
          if (status) status.textContent = '● 200 OK · done';
        }
      }, 18);
    }
    function fire() {
      var p = currentPrompt();
      if (status) status.textContent = '◌ 请求中…';
      if (!out) return;
      out.textContent = '';
      var payload = responseFor(state.ep, state.ep === 'tags' ? '' : p);
      setTimeout(function () { streamOut(payload); }, H.reduce ? 0 : 260);
    }

    epChips.forEach(function (c) { c.addEventListener('click', function () { setEndpoint(c.getAttribute('data-ep')); }); });
    langTabs.forEach(function (t) { t.addEventListener('click', function () { setLang(t.getAttribute('data-lang')); }); });
    H.qsa('[data-pg-preset]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!promptEl) return;
        promptEl.value = b.getAttribute('data-pg-preset');
        refreshCode();
        promptEl.focus();
      });
    });
    if (promptEl) promptEl.addEventListener('input', refreshCode);
    if (send) send.addEventListener('click', fire);
    if (promptEl) promptEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); fire(); } });
    if (copyBtn && code) {
      copyBtn.addEventListener('click', function () {
        H.copy(code.textContent).then(function (ok) {
          if (!ok) { H.toast('复制失败，请手动选择文本'); return; }
          copyBtn.textContent = '已复制 ✓';
          H.toast('代码已复制到剪贴板');
          setTimeout(function () { copyBtn.textContent = '复制代码'; }, 1500);
        });
      });
    }
    setEndpoint(state.ep);
    setLang('curl');
    /* first paint of the terminal: a quiet placeholder */
    if (out && !out.textContent.trim()) {
      out.textContent = '// 点击「发送请求」查看 ' + MODEL + ' 的模拟响应\n// 真实接口由应用内置运行时在 http://127.0.0.1:11434 提供';
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    H.qsa('[data-playground]').forEach(initRoot);
  });
})();
