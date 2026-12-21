// 构建后处理：给 @font-face 的字体地址加「CDN + 原站」双源兜底。
// 背景：CSS 从 jsDelivr 加载时，里面的相对 url(./x.woff2) 也走 jsDelivr；
// jsDelivr 偶尔会返回缓存的 403（包体积误判），字体就整族回退成系统字体，
// 表现为「英文/数字突然换字体」。这里让每个字体先试 CDN，失败自动回落 GitHub Pages 原站。
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const CDN = 'https://cdn.jsdelivr.net/gh/fengrong888/Portfolio@main/docs/assets/'
const ORIGIN = 'https://fengrong888.github.io/Portfolio/assets/'
const DIRS = ['dist/assets', 'docs/assets']

let total = 0
for (const dir of DIRS) {
  if (!fs.existsSync(dir)) continue
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.css')) continue
    const p = path.join(dir, f)
    let css = fs.readFileSync(p, 'utf8')
    let n = 0
    css = css.replace(/url\(\.\/([^)?]+\.woff2)\) format\("woff2"\)/g, (m, name) => {
      const fontPath = path.join(dir, name)
      if (!fs.existsSync(fontPath)) return m
      const v = crypto.createHash('md5').update(fs.readFileSync(fontPath)).digest('hex').slice(0, 8)
      n++
      return `url(${CDN}${name}?v=${v}) format("woff2"),url(${ORIGIN}${name}) format("woff2")`
    })
    if (n) {
      // 内容变了但文件名不变会撞上 CDN 的旧缓存，所以按新内容改掉 CSS 文件名，
      // 并同步改写 index.html 里的引用（CDN 地址 + onerror 回退地址）。
      const hash = crypto.createHash('md5').update(css).digest('hex').slice(0, 8)
      const newName = `index-${hash}.css`
      const newPath = path.join(dir, newName)
      fs.writeFileSync(newPath, css)
      const htmlPath = path.join(dir, '..', 'index.html')
      if (fs.existsSync(htmlPath)) {
        let html = fs.readFileSync(htmlPath, 'utf8')
        html = html.split(f).join(newName)
        fs.writeFileSync(htmlPath, html)
      }
      total += n
      console.log(`[font-fallback] ${p}：${n} 处字体加了原站兜底 → ${newName}`)
    }
  }
}
console.log(`[font-fallback] 共处理 ${total} 处`)
