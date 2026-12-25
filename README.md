# EOCEAN · Anson 的小游戏

个人游戏作品页，包含《小橘烤串》《深岩守望》和七款预告。页面仅供展示，不包含游戏代码、试玩或商店跳转。

## 预览

直接打开 index.html，或使用 Node.js 20 及以上版本运行 `npm run dev`，在浏览器打开 http://127.0.0.1:43819/ 。无需安装依赖。

## 维护

- `index.html` 存放中文内容、英文译文、平台状态、署名与邮箱。
- `art/` 存放页面使用的 WebP 图片和 SVG 字标。
- `site.css` 负责布局、配色与动效。`app.js` 负责游戏切换、横向浏览、语言选择和联系信息。
- `npm run build` 将发布文件复制到 dist 目录。`npm test` 检查脚本、页面内容、资源引用和构建结果。
- Vercel 从 main 分支构建并发布 dist 目录。官网为 https://www.eoceantech.cn 。

插画用来表现玩法，游戏内画面可能有所不同。
