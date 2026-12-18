# Portfolio · 平面设计作品集网站

暗色系高级克制风格的设计师作品集网站（React + Vite），打开即展示瀑布流作品。

## 本地运行

```bash
npm install
npm run dev      # 开发预览
npm run build    # 构建到 dist/
```

## 作品内容在哪里改

- 作品数据：`src/data/works.js` —— 每个作品包含封面 `img`、详情图 `shots`、标题、简介、悬停色 `hover`
- 作品图片：唯一图源是 `docs/works/`（jsDelivr 从这里取图）。`public/works/` 是构建时自动同步出来的临时目录，已加入 `.gitignore`，不要往里手工放文件——同一批图在仓库里存两份会撑爆 CDN 限额
- 关于我：`src/components/About.jsx` + `public/portrait.jpg`、`public/brand-wall.png`
- 联系页：`src/components/Contact.jsx`
- 页脚：`src/components/Footer.jsx`

## 在线编辑模式

网站内置编辑模式：按 `Shift + E` 进入，直接点击文字即可修改（保存在浏览器本地）；再次按 `Shift + E` 退出。

## 部署（GitHub Pages · 分支部署）

构建产物在 `docs/` 目录，已随仓库提交；Pages 从 `main` 分支的 `/docs` 目录发布。

更新网站的步骤：
1. `npm run build`（重新构建到 dist/）
2. 把 dist 内容同步到 `docs/` 目录
3. 提交并推送到 main，Pages 自动更新

访问地址：`https://fengrong888.github.io/Portfolio/`


## 重要：仓库体积必须保持在 50MB 以内

线上图片走 jsDelivr（`cdn.jsdelivr.net/gh/fengrong888/Portfolio@main/...`），**它拒绝服务超过 50MB 的仓库**。一旦超限，所有没被 CDN 缓存过的文件都会返回 403 `Package size exceeded the configured limit of 50 MB`，表现为整站图片全部加载不出来、新加的作品图片更是直接"消失"。

当前体积约 32MB，几条纪律：

- 作品图维持现有规格（详情 1200px、封面 620px），单张 200KB 以内；
- 后台上传详情图的上限是 1800px / 质量 0.8、封面 700 / 0.85（`src/lib/edits.js` 的 `compressImage` + `AdminPanel.jsx`），不要再调大；
- `docs/assets/` 只保留当前 `index.html` 引用的 JS/CSS 和字体，历史哈希产物不要留（每次构建都会新增，需要定期清）；
- 上传新作品后顺手看一眼：`git ls-tree -r -l origin/main | awk '{s+=$4} END {print s/1024/1024"MB"}'`
