/* ==========================================================================
   Horizon Code — site data (single source of truth for every page)
   ========================================================================== */
(function () {
  'use strict';

  var REPO = 'skyline-horizon/skyline-horizon.github.io';
  var TAG = 'v1.126.0';
  var BASE = 'https://github.com/' + REPO + '/releases/download/' + TAG + '/';

  var HORIZON = {
    brand: 'Horizon Code',
    version: '1.126.0',
    electron: '42.2.0',
    base: 'Visual Studio Code 1.126.0',
    tag: TAG,
    repo: REPO,
    repoUrl: 'https://github.com/' + REPO,
    pages: 'https://skyline-horizon.github.io/',
    issued: '2026-12-20',
    built: '2026-08-30',
    signature: 'Skyline Engineering',
    downloadBase: BASE,
    assets: {
      exe: {
        name: 'Horizon.exe',
        size: 226844160,
        sha256: '7fca6e0ce919ab41762641e94745b00cc13baddeceddec652840669ad526986f',
        url: BASE + 'Horizon.exe'
      },
      zip: {
        name: 'HorizonCode-win32-x64-fixed.zip',
        size: 2579582282,
        sha256: '7859613423347b4393dbb3cca45c2083733294b3a7b69a5dcf7d94aa3b99feb8',
        partSize: 1350000000
      },
      parts: [
        {
          name: 'HorizonCode-win32-x64-fixed.zip.001',
          size: 1350000000,
          sha256: '0b349b2fd0af2c33e9ead6a1f236024e9534c96158acc50f38ad4549a1d2eeaa',
          url: BASE + 'HorizonCode-win32-x64-fixed.zip.001'
        },
        {
          name: 'HorizonCode-win32-x64-fixed.zip.002',
          size: 1229582282,
          sha256: '080c477bf45bc96eabb9457092ede3dce43906ee4ffece5b1e6c96d0d0869cf7',
          url: BASE + 'HorizonCode-win32-x64-fixed.zip.002'
        }
      ],
      merge: {
        name: 'HorizonCode-merge-parts.bat',
        size: 0,
        sha256: '',
        url: BASE + 'HorizonCode-merge-parts.bat'
      }
    },
    localApi: 'http://127.0.0.1:11434',
    modelHandle: 'horizon-nova-0.5b-turbo-instruct',
    modelName: 'Horizon-Nova-0.5B-Turbo-Instruct'
  };

  /* Model naming families — mirrors brandMapper.js inside the app */
  var SERIES = [
    {
      id: 'Nova', letter: 'N', family: 'Qwen', match: 'qwen',
      orb: 'linear-gradient(135deg,#E87345 0%,#B2401F 100%)', color: '#B2401F',
      glow: 'radial-gradient(620px 320px at 88% -8%, rgba(224,82,42,.16), transparent 70%)',
      desc: '命名体系里的「新星」。所有 Qwen 系模型都归入 Nova —— 从随应用内置的 0.5B 随行模型，到 7B 指令模型与 30B 级 MoE 模型，构成最完整的梯度。',
      samples: ['qwen2.5-0.5b-instruct-q4_k_m.gguf', 'qwen2.5-7b-instruct-q5_k_m.gguf', 'qwen3-30b-a3b.gguf']
    },
    {
      id: 'Photon', letter: 'P', family: 'DeepSeek', match: 'deepseek',
      orb: 'linear-gradient(135deg,#C6A171 0%,#8B6A45 100%)', color: '#8B6A45',
      glow: 'radial-gradient(620px 320px at 88% -8%, rgba(178,135,79,.16), transparent 70%)',
      desc: '「光子」—— 对应 DeepSeek 系。带 r1 / reasoner 字样的推理蒸馏模型会自动打上 Instruct 标签，一眼分辨对话模型与推理模型。',
      samples: ['DeepSeek-R1-Distill-Qwen-7B-Q4_K_M.gguf', 'deepseek-v3-q4_k_m.gguf', 'deepseek-r1-14b-chat.gguf']
    },
    {
      id: 'Titan', letter: 'T', family: 'Llama', match: 'llama',
      orb: 'linear-gradient(135deg,#6B6155 0%,#2A241E 100%)', color: '#4A4037',
      glow: 'radial-gradient(620px 320px at 88% -8%, rgba(90,78,64,.16), transparent 70%)',
      desc: '「泰坦」—— 对应 Llama 系。8B 是 Pro 档的起点，41B 以上跃升 Ultra，70B 以上则是 ProMax；一旦文件名带 q4 / q5 量化，档位统一写作 Turbo。',
      samples: ['Meta-Llama-3.1-8B-Instruct-Q4_K_M.gguf', 'llama-3.3-70b-instruct-fp16.gguf', 'llama-3.2-3b-instruct-q8_0.gguf']
    },
    {
      id: 'Vortex', letter: 'V', family: 'Mistral / Mixtral', match: 'mistral | mixtral',
      orb: 'linear-gradient(135deg,#8E9473 0%,#4E5540 100%)', color: '#5E664A',
      glow: 'radial-gradient(620px 320px at 88% -8%, rgba(122,132,96,.16), transparent 70%)',
      desc: '「旋涡」—— 对应 Mistral 与 Mixtral。名称里的 8x7b 这类写法会被识别为 MoE 结构并换算为 56B 总参数，是命名工坊里最容易让人惊讶的一类。',
      samples: ['mixtral-8x7b-instruct-v0.1-Q4_K_M.gguf', 'Mistral-7B-Instruct-v0.3-Q4_K_M.gguf', 'mixtral-8x22b-instruct-fp16.gguf']
    },
    {
      id: 'Eclipse', letter: 'E', family: 'Phi', match: 'phi',
      orb: 'linear-gradient(135deg,#7A6C63 0%,#37322B 100%)', color: '#5A5049',
      glow: 'radial-gradient(620px 320px at 88% -8%, rgba(90,78,68,.16), transparent 70%)',
      desc: '「日蚀」—— 对应 Microsoft Phi 系小参数模型。轻巧、适合端侧，是旧笔记本上跑本地补全的首选家族。',
      samples: ['phi-4-14b-q4_k_m.gguf', 'Phi-3.5-mini-instruct-Q4_K_M.gguf', 'phi-4-mini-instruct-q8_0.gguf']
    },
    {
      id: 'Aurora', letter: 'A', family: 'Yi', match: 'yi',
      orb: 'linear-gradient(135deg,#D29470 0%,#98553B 100%)', color: '#98553B',
      glow: 'radial-gradient(620px 320px at 88% -8%, rgba(200,120,80,.16), transparent 70%)',
      desc: '「极光」—— 对应 01.AI 的 Yi 系。中英双语表现均衡，chat / instruct 标签自动补全，9B 在未量化时落入 Pro 档。',
      samples: ['yi-1.5-9b-chat-q4_k_m.gguf', 'yi-1.5-34b-chat-fp16.gguf', 'yi-coder-9b-chat-q4_k_m.gguf']
    },
    {
      id: 'Orion', letter: 'O', family: '其他全部', match: 'fallback',
      orb: 'linear-gradient(135deg,#8A6E4C 0%,#2C2116 100%)', color: '#6C5437',
      glow: 'radial-gradient(620px 320px at 88% -8%, rgba(138,110,76,.16), transparent 70%)',
      desc: '「猎户」—— 兜底系列。Gemma、Command、InternLM 以及任何未命中前六族的 GGUF，都会被稳稳接进 Orion，不会没有名字。',
      samples: ['gemma-2-9b-it-q4_k_m.gguf', 'command-r-plus-q4_k_m.gguf', 'internlm2_5-7b-chat-q4_k_m.gguf']
    }
  ];

  var TIERS = [
    { id: 'Nano', rule: '参数 < 3B（未量化）' },
    { id: 'Micro', rule: '3B ≤ 参数 < 8B' },
    { id: 'Pro', rule: '8B ≤ 参数 < 21B' },
    { id: 'Max', rule: '21B ≤ 参数 < 41B' },
    { id: 'Ultra', rule: '41B ≤ 参数 < 70B' },
    { id: 'ProMax', rule: '70B ≤ 参数 < 1T' },
    { id: 'Tera', rule: '参数 ≥ 1T（规划档位，未来自研万亿模型）' },
    { id: 'Turbo', rule: 'Q4 / Q5 / Int4 / Q8 / Int8 量化（优先）' },
    { id: 'Lite', rule: 'Q2 / Q3 量化（优先）' },
    { id: 'Elite', rule: 'FP16 / FP32 精度（优先）' },
    { id: 'Core', rule: '文件名未包含参数量' }
  ];

  /* Simulated marketplace rows — real open-weight repositories, names mapped live by the app's algorithm */
  var MARKET = [
    { id: 'Qwen/Qwen2.5-7B-Instruct-GGUF', downloads: 12800000, tags: ['gguf', 'q4_k_m', 'text-generation'] },
    { id: 'Qwen/Qwen2.5-Coder-7B-Instruct-GGUF', downloads: 3400000, tags: ['gguf', 'q4_k_m', 'code'] },
    { id: 'Qwen/Qwen3-30B-A3B-GGUF', downloads: 1700000, tags: ['gguf', 'moe', 'text-generation'] },
    { id: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B-GGUF', downloads: 2900000, tags: ['gguf', 'q4_k_m', 'reasoning'] },
    { id: 'bartowski/Meta-Llama-3.1-8B-Instruct-GGUF', downloads: 2100000, tags: ['gguf', 'q4_k_m', 'chat'] },
    { id: 'bartowski/mixtral-8x7b-instruct-v0.1-GGUF', downloads: 1200000, tags: ['gguf', 'moe', 'mixtral'] },
    { id: 'microsoft/Phi-3.5-mini-instruct-GGUF', downloads: 890000, tags: ['gguf', 'q4_k_m', 'small'] },
    { id: 'bartowski/yi-1.5-9B-Chat-GGUF', downloads: 410000, tags: ['gguf', 'chat', 'bilingual'] },
    { id: 'bartowski/gemma-2-9b-it-GGUF', downloads: 780000, tags: ['gguf', 'q4_k_m', 'chat'] }
  ];

  /* Bundled model pipeline steps — each maps to a real code path in horizonMainService.js */
  var PIPELINE = [
    {
      n: '01', t: '随包 GGUF', s: 'resources/horizon/preset-models/qwen2.5-0.5b-instruct-q4_k_m.gguf',
      k: '来源', d: '安装包里躺着 468.6 MB 的 Qwen2.5-0.5B-Instruct（Q4_K_M）权重。首次启动时它会被复制到用户模型目录，不重复下载、不联网。'
    },
    {
      n: '02', t: '内置 Ollama 运行时', s: 'ollama.exe serve → 127.0.0.1:11434',
      k: '推理进程', d: '运行时以 <code>OLLAMA_HOST=127.0.0.1:11434</code> 在本机拉起，只监听回环地址；随后 <code>ollama create</code> 把权重注册成 <code>horizon-nova-0.5b-turbo-instruct</code> 并发送一次 ping 探活。'
    },
    {
      n: '03', t: '模型注册表', s: 'model-registry.json → horizon:model-status',
      k: '状态同步', d: '文件监听器持续观察模型目录里新出现的 <code>.gguf</code>，等待写入大小稳定 3 秒后自动加载，并通过 <code>horizon:model-status</code> 事件把 ready 状态推给状态栏与模型选择器。'
    },
    {
      n: '04', t: 'Continue 配置', s: '~/.continue/config.yaml → provider: ollama',
      k: '编辑器接入', d: '首次启动自动写入 Continue 配置，把 <code>Horizon-Nova-0.5B-Turbo-Instruct</code> 指派到 chat / edit / apply / autocomplete 四个角色；同时把界面语言默认设为 zh-cn。'
    },
    {
      n: '05', t: 'Horizon Chat 与工具调用', s: 'POST /api/chat → horizon-tools 代码块',
      k: '对话出口', d: '侧栏的 Horizon Chat 把对话发往 <code>/api/chat</code>；当回复里出现 <code>```horizon-tools</code> 围栏时，编排器依次执行 read_file、write_edit、run_terminal_command、search_code，再把结果回填给模型续写。'
    }
  ];

  /* Interactive mock content */
  var FILES = {
    'aurora-notes/src/horizon.ts': {
      lang: 'ts',
      code: [
        '// aurora-notes · local-first note engine',
        "import { createSignal, derive } from './signal';",
        "import { HorizonRuntime } from './runtime';",
        '',
        '// 1. connect to the bundled local runtime',
        'const runtime = new HorizonRuntime({',
        "  endpoint: 'http://127.0.0.1:11434',",
        "  model: 'horizon-nova-0.5b-turbo-instruct',",
        '  autoLoad: true,',
        '});',
        '',
        '// 2. every note is summarised on this machine',
        'export async function summarise(note: string) {',
        "  const reply = await runtime.chat([",
        '    { role: \'system\', content: \'You are Horizon.\' },',
        '    { role: \'user\', content: note },',
        '  ]);',
        '  return reply.trim();',
        '}',
        '',
        'export const ready = derive(runtime.status, (s) => s === \'ready\');'
      ]
    },
    'aurora-notes/src/runtime.ts': {
      lang: 'ts',
      code: [
        '// thin client for the Horizon local runtime',
        'export class HorizonRuntime {',
        '  constructor(private opts: Options) {}',
        '',
        '  async chat(messages: Message[]) {',
        "    const res = await fetch(`${this.opts.endpoint}/api/chat`, {",
        "      method: 'POST',",
        "      headers: { 'content-type': 'application/json' },",
        '      body: JSON.stringify({',
        '        model: this.opts.model,',
        '        messages,',
        '        stream: false,',
        '      }),',
        '    });',
        '    const data = await res.json();',
        '    return data.message.content;',
        '  }',
        '}'
      ]
    },
    'aurora-notes/src/signal.ts': {
      lang: 'ts',
      code: [
        '// 40-line reactive core, zero dependencies',
        'type Listener<T> = (value: T) => void;',
        '',
        'export function createSignal<T>(initial: T) {',
        '  let value = initial;',
        '  const listeners = new Set<Listener<T>>();',
        '  return {',
        '    get: () => value,',
        '    set(next: T) { value = next; listeners.forEach((l) => l(value)); },',
        '    subscribe: (l: Listener<T>) => (listeners.add(l), () => listeners.delete(l)),',
        '  };',
        '}',
        '',
        'export const derive = <A, B>(signal: Signal<A>, fn: (a: A) => B) => fn(signal.get());'
      ]
    },
    'aurora-notes/package.json': {
      lang: 'json',
      code: [
        '{',
        '  "name": "aurora-notes",',
        '  "version": "0.4.0",',
        '  "type": "module",',
        '  "scripts": {',
        '    "dev": "vite",',
        '    "build": "vite build"',
        '  },',
        '  "dependencies": {',
        '    "marked": "^15.0.0",',
        '    "nanoid": "^5.0.7"',
        '  }',
        '}'
      ]
    },
    'aurora-notes/README.md': {
      lang: 'md',
      code: [
        '# Aurora Notes',
        '',
        'A tiny local-first notebook that runs on **Horizon Code**.',
        '',
        '- Summaries never leave the laptop',
        '- Model: `horizon-nova-0.5b-turbo-instruct`',
        '- Runtime: bundled Ollama on `127.0.0.1:11434`',
        '',
        '> Open the Horizon Models view and pick a ready model',
        '> to start chatting from the sidebar.'
      ]
    }
  };

  var CHAT_SCRIPTS = [
    {
      ask: '帮我看看 summarise() 是怎么调用本地模型的',
      tools: [
        { name: 'search_code', args: '{"pattern":"horizon-nova","maxResults":5}', out: 'aurora-notes/src/horizon.ts: model: \'horizon-nova-0.5b-turbo-instruct\'' },
        { name: 'read_file', args: '{"path":"aurora-notes/src/horizon.ts"}', out: 'written 24 lines' }
      ],
      answer: 'summarise() 先把笔记内容包装成 system + user 两条消息，再调用 HorizonRuntime.chat()，\n它以 POST 发往 http://127.0.0.1:11434/api/chat，model 指向 horizon-nova-0.5b-turbo-instruct，\n最后取 data.message.content 作为摘要返回。整条链路只走本机回环地址。'
    },
    {
      ask: '给 summarise() 加一行注释，说明它不联网',
      tools: [
        { name: 'read_file', args: '{"path":"aurora-notes/src/horizon.ts"}', out: 'written 24 lines' },
        { name: 'write_edit', args: '{"path":"aurora-notes/src/horizon.ts"}', out: 'written C:\\work\\aurora-notes\\src\\horizon.ts' }
      ],
      answer: '已在 summarise() 上方补上注释「// 仅调用 127.0.0.1:11434，不产生任何外部网络请求」，\n并通过 write_edit 写回 aurora-notes/src/horizon.ts。'
    },
    {
      ask: '跑一下项目里有哪些依赖，顺便看看 marked 有没有已知问题',
      tools: [
        { name: 'run_terminal_command', args: '{"command":"npm ls --depth=0"}', out: 'command sent to terminal: npm ls --depth=0' }
      ],
      answer: '终端已执行 npm ls --depth=0，项目直接依赖为 marked ^15.0.0 与 nanoid ^5.0.7。\n想核对 marked 的已知 issue，可以在命令面板运行「深度调研此模块」并选择 marked。'
    }
  ];

  var API_BASES = {
    tags: {
      method: 'GET', path: '/api/tags', title: '列出本地模型',
      reqNote: '无需请求体',
      curl: "curl http://127.0.0.1:11434/api/tags",
      py: "import requests\n\nr = requests.get(\"http://127.0.0.1:11434/api/tags\")\nprint(r.json()[\"models\"])",
      js: "const res = await fetch('http://127.0.0.1:11434/api/tags');\nconst { models } = await res.json();\nconsole.log(models.map(m => m.name));"
    },
    chat: {
      method: 'POST', path: '/api/chat', title: '多轮对话',
      curl: "curl http://127.0.0.1:11434/api/chat \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n    \"model\": \"horizon-nova-0.5b-turbo-instruct\",\n    \"messages\": [\n      { \"role\": \"user\", \"content\": \"用一句话介绍 Horizon Code\" }\n    ],\n    \"stream\": false\n  }'",
      py: "import requests\n\nr = requests.post(\"http://127.0.0.1:11434/api/chat\", json={\n    \"model\": \"horizon-nova-0.5b-turbo-instruct\",\n    \"messages\": [{\"role\": \"user\", \"content\": prompt}],\n    \"stream\": False,\n})\nprint(r.json()[\"message\"][\"content\"])",
      js: "const res = await fetch('http://127.0.0.1:11434/api/chat', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({\n    model: 'horizon-nova-0.5b-turbo-instruct',\n    messages: [{ role: 'user', content: prompt }],\n    stream: false,\n  }),\n});\nconst data = await res.json();\nconsole.log(data.message.content);"
    },
    generate: {
      method: 'POST', path: '/api/generate', title: '单轮补全',
      curl: "curl http://127.0.0.1:11434/api/generate \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n    \"model\": \"horizon-nova-0.5b-turbo-instruct\",\n    \"prompt\": \"// 写一个防抖函数\",\n    \"stream\": false\n  }'",
      py: "import requests\n\nr = requests.post(\"http://127.0.0.1:11434/api/generate\", json={\n    \"model\": \"horizon-nova-0.5b-turbo-instruct\",\n    \"prompt\": prompt,\n    \"stream\": False,\n})\nprint(r.json()[\"response\"])",
      js: "const res = await fetch('http://127.0.0.1:11434/api/generate', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({\n    model: 'horizon-nova-0.5b-turbo-instruct',\n    prompt,\n    stream: false,\n  }),\n});\nconsole.log((await res.json()).response);"
    },
    openai: {
      method: 'POST', path: '/v1/chat/completions', title: 'OpenAI 兼容',
      curl: "curl http://127.0.0.1:11434/v1/chat/completions \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\n    \"model\": \"horizon-nova-0.5b-turbo-instruct\",\n    \"messages\": [\n      { \"role\": \"user\", \"content\": \"用一句话介绍 Horizon Code\" }\n    ]\n  }'",
      py: "from openai import OpenAI\n\nclient = OpenAI(\n    base_url=\"http://127.0.0.1:11434/v1\",\n    api_key=\"ollama\",  # local runtime ignores the key\n)\nreply = client.chat.completions.create(\n    model=\"horizon-nova-0.5b-turbo-instruct\",\n    messages=[{\"role\": \"user\", \"content\": prompt}],\n)\nprint(reply.choices[0].message.content)",
      js: "import OpenAI from 'openai';\n\nconst client = new OpenAI({\n  baseURL: 'http://127.0.0.1:11434/v1',\n  apiKey: 'ollama',\n});\nconst reply = await client.chat.completions.create({\n  model: 'horizon-nova-0.5b-turbo-instruct',\n  messages: [{ role: 'user', content: prompt }],\n});\nconsole.log(reply.choices[0].message.content);"
    }
  };

  window.HORIZON = HORIZON;
  window.HORIZON_SERIES = SERIES;
  window.HORIZON_TIERS = TIERS;
  window.HORIZON_MARKET = MARKET;
  window.HORIZON_PIPELINE = PIPELINE;
  window.HORIZON_FILES = FILES;
  window.HORIZON_CHAT = CHAT_SCRIPTS;
  window.HORIZON_API = API_BASES;
})();
