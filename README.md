# Profile Pages of Hailuo

> Build by Gemini Neon - Extra High


## 技术栈

本项目直接静态部署在 Cloudflare Pages 上，如果后面想买服务器的话就会跑在服务器上qwq。

| 类别 | 技术选型 | 说明 |
| :--- | :--- | :--- |
| **文档结构** | HTML5 | 语义化标签、ARIA 无障碍属性、SEO / Open Graph 元信息、`dns-prefetch` / `preload` |
| **样式系统** | CSS3 | CSS Custom Properties、`clip-path: polygon()`、Grid / Flexbox、`clamp()`、`100svh`、`backdrop-filter`、`@font-face`、响应式媒体查询、`prefers-reduced-motion` |
| **交互逻辑** | Vanilla JavaScript (ES2017+) | 经典 IIFE 模块化脚本（无 ESM 跨域限制，兼容本地与静态托管）、`async/await`、History API / Hash 路由、`pageshow` 生命周期 |
| **动画与图形** | HTML5 Canvas 2D + SVG + CSS Animations | 双层 DPR 自适应 60/120fps Canvas 渲染引擎（赛璐璐海浪、手绘气泡、玻璃裂纹、45° 菱形晶格、斜切面板）、临界阻尼弹簧 `requestAnimationFrame` 滚轮滑移、内联矢量图标 |
| **字体资源** | 本地自托管 WOFF2 | `Archivo` (900 Normal / Italic)、`Cormorant Garamond` (400 / 500)、`Urbanist` (400 / 700)，完全离线加载 |
| **媒体资源** | HTML5 Video (H.264 MP4) + WebP | 4K `faststart`（`moov` 前置）双视频无缝帧衔接循环 + 全息碎片 WebP 叠加层 |
| **部署托管** | Cloudflare Pages | 根目录直出静态托管，配合 `_headers` 实现边缘/浏览器分层缓存与安全响应头 |

---

## 浏览器推荐访问版本

| 浏览器 | 最低推荐版本 |
| :--- | :--- |
| **Google Chrome** | `>= 108` |
| **Microsoft Edge** | `>= 108` |
| **Mozilla Firefox** | `>= 103` |
| **Apple Safari / iOS Safari** | `>= 15.4` |
