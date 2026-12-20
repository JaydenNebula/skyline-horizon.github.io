# Horizon Code — 官方网站与发布仓库

这是 **Horizon Code** 的官方站点源码与 Release 资产仓库。

- 官网：https://skyline-horizon.github.io/
- 下载中心：https://skyline-horizon.github.io/download.html
- 模型与 API 文档：https://skyline-horizon.github.io/models.html

## 站点结构

```
index.html          首页（交互式编辑器窗口、能力清单、Agent 循环、模型简报、下载 CTA）
download.html       下载中心（完整包分卷、Horizon.exe、合并脚本、SHA-256、四步安装、FAQ）
models.html         模型与 API 文档（端点参考、参数、在线调试、命名规则与自研型号拼装器、开发者测试声明）
404.html            定制 404
assets/css/site.css Paper & Ink 设计系统：奶油白纸面、近黑墨色、单一日出橙红强调、线性单色图标、克制留白
assets/js/           data / motion(FLIP 与揭示动效) / forge(命名算法) / api(接口演示) / app-demo(交互窗口) / loop(Agent 循环) / site
assets/fonts/        自托管 Inter Variable 与 JetBrains Mono，无第三方字体请求
```

站点是纯静态 HTML / CSS / JS，无运行时构建步骤、无外部 CDN 依赖，由 GitHub Pages 直接从 `main` 根目录发布。源码分段维护在 `tools/css_parts/`、`tools/html_parts/`，用 `tools/build_css.py` / `tools/build_html.py` 拼装；`tools/e2e_local.py` 为本地 Chromium 端到端验收。

## 发布资产（Release `v1.126.0`）

| 文件 | 大小（字节） | SHA-256 |
| --- | ---: | --- |
| `HorizonCode-win32-x64-fixed.zip`（合并后的完整包） | 2,579,582,282 | `7859613423347b4393dbb3cca45c2083733294b3a7b69a5dcf7d94aa3b99feb8` |
| `HorizonCode-win32-x64-fixed.zip.001`（分卷 1/2） | 1,350,000,000 | `0b349b2fd0af2c33e9ead6a1f236024e9534c96158acc50f38ad4549a1d2eeaa` |
| `HorizonCode-win32-x64-fixed.zip.002`（分卷 2/2） | 1,229,582,282 | `080c477bf45bc96eabb9457092ede3dce43906ee4ffece5b1e6c96d0d0869cf7` |
| `Horizon.exe`（单文件主程序） | 226,844,160 | `7fca6e0ce919ab41762641e94745b00cc13baddeceddec652840669ad526986f` |
| `HorizonCode-merge-parts.bat`（合并脚本） | — | 纯文本，可审阅 |

完整压缩包 2.40 GB，超过 GitHub Release 单个资产 2 GiB 上限，因此按字节无损拆为 `.001` 与 `.002` 两个分卷；在 Windows 上双击 `HorizonCode-merge-parts.bat` 或执行

```bat
copy /b HorizonCode-win32-x64-fixed.zip.001+HorizonCode-win32-x64-fixed.zip.002 HorizonCode-win32-x64-fixed.zip
```

即可还原出与上表 SHA-256 完全一致的原始 zip。

## 口径说明

- 模型接口暂时开放，可直接通过 API 接口调用；自研模型处于开发者测试阶段。
- 应用内置运行时在 `http://127.0.0.1:11434` 提供 Ollama 原生 API 与 OpenAI 兼容的 Chat Completions 接口。
- Horizon Code 基于 Visual Studio Code 构建并遵循 MIT 许可，与 Microsoft、Ollama、Continue 等第三方无隶属或背书关系。

Skyline Engineering · Skyline Horizon
