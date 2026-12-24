// 作品类别的统一来源：作品页筛选栏、后台分类按钮共用
export const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'branding', label: '品牌设计' },
  { key: 'packaging', label: '包装设计' },
  { key: 'ip', label: 'IP设计' },
  { key: 'product', label: '产品设计' },
  { key: 'font', label: '字体设计' }
]

// 后台分类按钮只列真实类别（不含 ALL）
export const GROUPS = FILTERS.filter((f) => f.key !== 'all')

// 中文类别 → 分类键。后台没手动指定分类时，按关键词自动归位。
// 先判「包装」，让「品牌包装设计」这类复合类别落到 Packaging（作品本体是包装）。
export function catKey(cat) {
  const c = String(cat || '')
  if (/包装|包转/.test(c)) return 'packaging'
  if (/品牌|VIS|Logo/i.test(c)) return 'branding'
  if (/文创|IP/.test(c) || c === '设计项目') return 'ip'
  if (/字体|字库|font/i.test(c)) return 'font'
  if (/产品|插画/.test(c)) return 'product'
  return 'other'
}

// 作品最终归属：后台手动指定优先，否则按中文类别推断
export function workGroup(work) {
  const g = work && work.group
  if (g && GROUPS.some((f) => f.key === g)) return g
  return catKey(work && work.cat)
}