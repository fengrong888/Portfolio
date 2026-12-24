import { useMemo, useState } from 'react'
import { useWorks } from '../lib/edits'
import { FILTERS, workGroup } from '../lib/categories'
import WorkCard from './WorkCard'

export default function MasonryGrid() {
  const works = useWorks()
  const [active, setActive] = useState('all')

  const list = useMemo(
    () => (active === 'all' ? works : works.filter((w) => workGroup(w) === active)),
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
            {Array.from(f.label).map((ch, i) => (
              <span
                key={i}
                className={`filter__l${/[A-Za-z]/.test(ch) ? ' filter__l--en' : ''}`}
                style={{ '--i': i }}
              >
                {ch}
              </span>
            ))}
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