# Hailuo

基于《女神异闻录3 Reload》（*Persona 3 Reload*）与官网 `p3re.jp/en/` 视觉语言打造的纯原生静态个人主页，涵盖开屏 2 秒阈值加载与水幕入场、4K 结城理水下无缝循环背景、游戏内暂停菜单，以及 **Blog / Projects / Link** 三大板块与三套独立转场动效。

---

## 核心特性

- **智能 2 秒阈值开屏预加载**：优先将 100% 带宽分配给 4K 开场视频，加载耗时 `≤ 2s` 直接停留约 1.1s 后落浪入场；耗时 `> 2s` 自动浮现 P3R 风格 `LOADING //` 实时缓冲进度条，就绪后无缝衔接水幕动画；循环视频在开场阶段静默后台预载，零画质压缩。
- **三板块完整交互**：
  - **Blog**：点击后播放 P3R 赛璐璐海浪飞溅 + 斜切绯红尖楔 Cut-In 动画（停留约 1.5s），随后跳转至 `https://blog.hailuo4ever.com`。
  - **Projects**：1:1 复刻 `p3re.jp/en/` S.E.E.S. 横向画廊（临界阻尼弹簧 `rAF` 滚轮切卡、键盘 `← / →` 导航）+ 杂志风项目详情浮层，点击前往 GitHub 时播放独立的**棱镜碎裂 & 菱形晶格**转场动画。
  - **Link**：同源 S.E.E.S. 平台卡片画廊，内置多平台矢量图标，点击直接播放 **Social Link 阿尔卡纳蓝晶面板**转场动画并跳转（含 `mailto:` 自动复位）。
- **生产细节完备**：支持 `#projects` / `#link` Hash 路由与浏览器返回键、`pageshow`（bfcache）状态复位、`Ctrl / Cmd / 中键` 原生新标签打开、`prefers-reduced-motion` 无障碍降级，以及 Cloudflare Workers Static Assets 缓存与安全响应头。

---

## 技术栈（Tech Stack）

本项目采用**纯原生零构建（Zero-Build Vanilla Web）**架构，无需前端框架、打包器或后端服务，所有文件可直接静态部署。

| 类别 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| **文档结构** | HTML5 | 语义化标签、ARIA 无障碍属性、SEO / Open Graph 元信息、`dns-prefetch` / `preload` |
| **样式系统** | CSS3 | CSS Custom Properties、`clip-path: polygon()`、Grid / Flexbox、`clamp()`、`100svh`、`backdrop-filter`、`@font-face`、响应式媒体查询、`prefers-reduced-motion` |
| **交互逻辑** | Vanilla JavaScript (ES2017+) | 经典 IIFE 模块化脚本（无 ESM 跨域限制，兼容本地与静态托管）、`async/await`、History API / Hash 路由、`pageshow` 生命周期 |
| **动画与图形** | HTML5 Canvas 2D + SVG + CSS Animations | 双层 DPR 自适应 60/120fps Canvas 渲染引擎（赛璐璐海浪、手绘气泡、玻璃裂纹、45° 菱形晶格、斜切面板）、临界阻尼弹簧 `requestAnimationFrame` 滚轮滑移、内联矢量图标 |
| **字体资源** | 本地自托管 WOFF2 | `Archivo` (900 Normal / Italic)、`Cormorant Garamond` (400 / 500)、`Urbanist` (400 / 700)，完全离线加载 |
| **媒体资源** | HTML5 Video (H.264 MP4) + WebP | 4K `faststart`（`moov` 前置）双视频无缝帧衔接循环 + 全息碎片 WebP 叠加层 |
| **部署托管** | Cloudflare Workers (Static Assets) | 通过 `wrangler.jsonc` 根目录直出静态资源，配合 `_headers` 与 `.assetsignore` 实现缓存策略、安全响应头与自定义 `404.html` |

---

## 版本与依赖信息（Versions & Dependencies）

### 1. 运行时与构建依赖

- **第三方运行时依赖**：**无（0 dependencies）** — 不依赖 React / Vue / GSAP / jQuery / Tailwind 等任何外部库或在线 CDN。
- **构建工具依赖**：**无** — 无需 `package.json`、`node_modules` 或构建步骤，直接静态部署。

### 2. 浏览器最低兼容版本

基于项目实际使用的 Web 特性（`100svh`、`aspect-ratio`、`backdrop-filter`、`clip-path: polygon()`、`clamp()`、Canvas 2D、H.264 MP4、CSS Font Loading API、ES2017）：

| 浏览器 | 最低推荐版本 |
| :--- | :--- |
| **Google Chrome** | `>= 108` |
| **Microsoft Edge** | `>= 108` |
| **Mozilla Firefox** | `>= 103` |
| **Apple Safari / iOS Safari** | `>= 15.4` |

### 3. 本地开发与预览环境（可选）

仅本地开发或脚本检查时按需使用，非上线运行依赖：

| 工具 | 用途 | 推荐版本 |
| :--- | :--- | :--- |
| **静态 HTTP 服务** | 本地预览（如 `python -m http.server`、`npx serve` 或 VS Code Live Server） | Python `>= 3.8` / 任意静态服务器 |
| **Node.js** | 可选语法校验（`node --check js/*.js`） | `>= 18.x` |
| **Git** | 推送代码至 GitHub 并触发 Cloudflare Workers Builds 自动部署 | `>= 2.x` |

### 4. 本地静态资源清单

| 资源路径 | 格式 / 规格 | 大小 |
| :--- | :--- | :--- |
| `assets/fv_intro_4k.mp4` | 4K H.264 MP4（`faststart`） | ~7.2 MB |
| `assets/fv_loop_4k.mp4` | 4K H.264 MP4（`faststart`） | ~6.8 MB |
| `assets/fv_hologram.webp` | WebP 透明全息碎片图 | ~42 KB |
| `assets/fonts/*.woff2` | 6 个本地 WOFF2 字体文件 | 合计 ~97 KB |

---

## 目录结构

```text
Hailuo_Profile/
├── index.html               # 主入口页（Loading、Hero、菜单、Projects、Links、三模式转场 DOM）
├── 404.html                 # 自定义 404 页面（由 `not_found_handling: "404-page"` 托管）
├── favicon.svg              # P3R 风格矢量站点图标
├── robots.txt               # 搜索引擎爬虫声明
├── _headers                 # Cloudflare 缓存策略与安全响应头
├── wrangler.jsonc           # Cloudflare Workers Static Assets 配置
├── .assetsignore            # 静态资源上传忽略清单（排除仓库与配置文件）
├── .gitattributes           # Git 换行符与二进制资源规则
├── .gitignore               # Git 忽略规则
├── README.md                # 项目说明文档
├── assets/
│   ├── fv_intro_4k.mp4      # 4K 结城理水花入场视频
│   ├── fv_loop_4k.mp4       # 4K 结城理水下无缝循环视频
│   ├── fv_hologram.webp     # 前景全息红晶粒子层
│   └── fonts/               # 本地 WOFF2 字体（Archivo / Cormorant Garamond / Urbanist）
├── css/
│   ├── style.css            # 全局样式、开屏 2s Loading、水幕动画、Hero 与主菜单
│   ├── projects.css         # Projects 官网 S.E.E.S. 画廊与详情页样式
│   ├── links.css            # Links 平台卡片画廊样式
│   └── transition.css       # 三套 P3R 跳转过场样式（Ocean / Prism / Link）
└── js/
    ├── projects-data.js     # Projects 数据配置文件
    ├── links-data.js        # Links 数据配置文件
    ├── transition.js        # 双层 Canvas 转场引擎（Ocean / Prism / Link）
    ├── projects.js          # Projects 画廊、弹簧滚轮与详情页控制器
    ├── links.js             # Links 画廊、平台图标库与直跳控制器
    └── main.js              # 开屏 2s 阈值预加载、无缝循环、主菜单与 Hash 路由
```

---

## 内容配置

- **修改项目列表**：编辑 `js/projects-data.js` 中的 `window.HAILUO_PROJECTS`（必填：`name`、`summary`、`repoUrl`；可选：`cover`、`year`、`role`、`tags`、`highlights`、`extraLinks`）。
- **修改平台链接**：编辑 `js/links-data.js` 中的 `window.HAILUO_LINKS`（必填：`platform`、`url`；可选：`label`、`handle`、`note`、`cover`）。
- **更新静态缓存版本**：修改 CSS/JS 后，同步递增 `index.html` 引用中的 `?v=1.0.0` 查询参数即可让访客立即拿到最新版。

---

## 本地预览与部署

### 本地预览

```powershell
python -m http.server 4173
```

随后在浏览器打开 `http://127.0.0.1:4173/` 即可预览。

### 部署到 Cloudflare Workers（Static Assets）

1. 将仓库推送到 GitHub。
2. 在 Cloudflare 控制台进入 **Workers & Pages** → **创建应用程序** → 连接 GitHub 仓库。
3. 保持以下构建配置：
   - **项目名称**：`hailuo-profile`（与 `wrangler.jsonc` 中的 `name` 一致）
   - **构建命令**：留空
   - **部署命令**：`npx wrangler deploy`
   - **预览命令**：`npx wrangler preview`
4. 部署完成后在 **设置 → 域和路由** 绑定自定义域名，`_headers`、`.assetsignore` 与 `404.html` 会自动生效。
