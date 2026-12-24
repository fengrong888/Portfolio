import { useMemo, useState } from 'react'
import { useWorks } from '../lib/edits'
import WorkCard from './WorkCard'

// 作品类别筛选：ALL 为全部，其余五类按作品的中文类别归并
export const FILTERS = [
  { key: 'all', label: 'ALL' },
  { key: 'branding', label: 'Branding' },
  { key: 'packaging', label: 'Packaging' },
  { key: 'ip', label: 'IP Design' },
  { key: 'product', label: 'Product Design' },
  { key: 'font', label: 'Font Design' }
]

// 中文类别 → 筛选键。后台改类别时按关键词自动归位，无需再改代码。
// 先判「包装」，让「品牌包装设计」这类复合类别落到 Packaging（作品本体是包装）。
export function catKey(cat) {
  const c = String(cat || '')
  if (/包装|包转/.test(c)) return 'packaging'
  if (/品牌|VIS|Logo/.test(c)) return 'branding'
  if (/文创|IP/.test(c) || c === '设计项目') return 'ip'
  if (/字体|字库|font/i.test(c)) return 'font'
  if (/产品|插画/.test(c)) return 'product'
  return 'other'
}

export default function MasonryGrid() {
  const works = useWorks()
  const [active, setActive] = useState('all')

  const list = useMemo(
    () => (active === 'all' ? works : works.filter((w) => catKey(w.cat) === active)),
    [works, active]
  )

  return (
    <>
      <div className="filters" role="tablist" aria-label="作品类别筛选">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={active === f.key}
            className={`filter${active === f.key ? ' is-active' : ''}`}
            onClick={() => setActive(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="masonry" key={active}>
        {list.map((work, i) => (
          <WorkCard key={work.id} work={work} index={i + 1} />
        ))}
      </div>
    </>
  )
}