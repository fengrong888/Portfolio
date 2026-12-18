// 为每张作品图生成内容指纹，构建时写进 src/data/img-versions.json。
// 前端 jsdelivrUrl() 会给图片 URL 追加 ?v=<指纹>，图片内容一变 URL 就变，
// 从而绕过 jsDelivr / 浏览器里残留的旧缓存（同名路径换图不再显示旧图）。
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const DIRS = ['docs/works', 'docs/data/imgs']
const OUT = 'src/data/img-versions.json'

const map = {}
for (const dir of DIRS) {
  if (!fs.existsSync(dir)) continue
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f)
    if (!fs.statSync(p).isFile()) continue
    if (!/\.(webp|jpe?g|png)$/i.test(f)) continue
    const hash = crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0, 8)
    map['./' + dir.replace(/^docs\//, '') + '/' + f] = hash
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(map) + '\n')
console.log(`[img-versions] ${Object.keys(map).length} 张图已生成指纹`)
