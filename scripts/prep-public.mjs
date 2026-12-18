// 构建/开发前把部署目录里的作品图同步到 public/，避免同一批图片在仓库里存两份
// （jsDelivr 对单个仓库有 50MB 限制，重复存储会直接让整站图片 403）
import { existsSync, mkdirSync, cpSync } from 'node:fs'

const src = 'docs/works'
const dst = 'public/works'
if (!existsSync(src)) {
  console.warn('[prep-public] 未找到 docs/works，跳过')
} else {
  mkdirSync(dst, { recursive: true })
  cpSync(src, dst, { recursive: true, force: true })
  console.log('[prep-public] 已同步作品图到 public/works')
}
