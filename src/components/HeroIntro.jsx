import { useEffect, useRef } from 'react'
import { useWorks, jsdelivrUrl, isCdnBad } from '../lib/edits'

// 开屏首页动画：黑底 + 右侧 Portfolio 大字；鼠标移动时随机作品封面
// 从鼠标中心最小放大浮现、旋转跟随鼠标轨迹、停留后缩小消失；
// 点击任意处进入作品瀑布流。
export default function HeroIntro({ onDone }) {
  const stageRef = useRef(null)
  const works = useWorks()

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    // 随机作品封面（尽量不连续重复）：优先走 jsDelivr 国内 CDN（熔断期回退原站），
    // 避免开屏被站内/境外图拖慢
    const toUrl = (u) => (isCdnBad() ? u : jsdelivrUrl(u))
    // 每个封面同时保留「CDN 地址」与「原站地址」，CDN 抽风时自动回退，避免破图
    const covers = works
      .map((w) => ({ cdn: toUrl(w.img), orig: w.img }))
      .filter((c) => c.cdn && c.orig)
    if (!covers.length) return

    // ---- 封面池：只有「确认加载成功」的图片才会被用于跟随动效 ----
    // 之前用 decode().catch() 兜底，加载失败也会被显示出来（黑底 + 右上角叉号的坏图）；
    // 现在未加载成功一律不出现，图片就绪后鼠标移动才出跟随效果。
    const loaded = []          // [{ im, url }] 已确认可用的图片
    const loadingState = new Map() // cdn -> state（避免同一张图重复请求）

    function loadCover(item) {
      const key = item.cdn
      const exist = loadingState.get(key)
      if (exist) return exist
      const st = { done: false, ok: false }
      loadingState.set(key, st)
      const attempt = (src, isLast) => {
        const im = new Image()
        im.decoding = 'async'
        // CDN 请求长时间挂起（不报错也不返回）时，超时后主动回退原站
        let timer = null
        const clear = () => { if (timer) { clearTimeout(timer); timer = null } }
        im.onload = () => {
          clear()
          if (st.done) return
          if (!im.naturalWidth || !im.naturalHeight) {
            // 拿到 0 尺寸说明解码坏了，按失败处理
            if (!isLast && item.orig && item.orig !== src) attempt(item.orig, true)
            else st.done = true
            return
          }
          st.done = true
          st.ok = true
          loaded.push({ im, url: src })
        }
        im.onerror = () => {
          clear()
          if (st.done) return
          // CDN 失败（403/404/超时）自动回退原站再试一次
          if (!isLast && item.orig && item.orig !== src) {
            attempt(item.orig, true)
            return
          }
          st.done = true
        }
        if (!isLast) {
          timer = setTimeout(() => {
            timer = null
            if (st.done) return
            if (item.orig && item.orig !== src) attempt(item.orig, true)
          }, 6000)
        }
        im.src = src
      }
      attempt(item.cdn, false)
      return st
    }

    let lastIdx = -1
    const pick = () => {
      if (!loaded.length) return null
      if (loaded.length === 1) return loaded[0]
      let idx = Math.floor(Math.random() * loaded.length)
      if (idx === lastIdx) idx = (idx + 1) % loaded.length
      lastIdx = idx
      return loaded[idx]
    }

    const rand = (min, max) => min + Math.random() * (max - min)
    const active = []
    const timers = new Set()

    // 预热：首批 8 张（错峰、不抢首屏带宽）；其余封面在需要时再加载
    let preloadIdle = null
    let warmed = false
    const warm = () => {
      if (preloadIdle !== null) {
        if (typeof cancelIdleCallback === 'function') cancelIdleCallback(preloadIdle)
        else window.clearTimeout(preloadIdle)
        preloadIdle = null
      }
      if (!warmed) {
        warmed = true
        covers.slice(0, 8).forEach(loadCover)
      }
      // 首批一张都没成功（CDN 异常等）→ 继续把剩余封面加载进来兜底
      if (!loaded.length) covers.forEach((c) => { if (!loadingState.has(c.cdn)) loadCover(c) })
    }
    // 空闲时预热（不阻塞开屏）；首次鼠标移动也会立即触发，缩短等待
    if (typeof requestIdleCallback === 'function') {
      preloadIdle = requestIdleCallback(warm, { timeout: 3000 })
    } else {
      preloadIdle = window.setTimeout(warm, 1200)
    }
    const schedule = (fn, delay) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        fn()
      }, delay)
      timers.add(id)
      return id
    }
    let lastMove = 0
    // 上一张生成时的鼠标位置（用于防止同一点重复生成堆积）
    let lastSpawnX = null
    let lastSpawnY = null
    // 记录上一次鼠标位置，用于计算移动轨迹方向 → 图片旋转跟随
    let lastX = null
    let lastY = null

    const isMobile = window.innerWidth <= 640
    const size = isMobile ? 118 : 180
    const minStep = isMobile ? 62 : 88

    function spawn(x, y) {
      const el = document.createElement('div')
      el.className = 'hero-intro__fx'
      // 固定步长：距上一张生成点 >= minStep 才生成 → 图片间距一致
      if (lastSpawnX !== null) {
        const dist = Math.hypot(x - lastSpawnX, y - lastSpawnY)
        if (dist < minStep) return
      }
      lastSpawnX = x
      lastSpawnY = y
      const offX = 0
      const offY = 0
      // 旋转跟随鼠标移动轨迹：轨迹方向角映射为图片旋转角度（幅度减小）
      let rot = 0
      if (lastX !== null && lastY !== null) {
        const dx = x - lastX
        const dy = y - lastY
        const dist = Math.hypot(dx, dy)
        if (dist > 4) {
          const dirDeg = (Math.atan2(dy, dx) * 180) / Math.PI
          rot = dirDeg * 0.1 + rand(-1, 1)
        } else {
          rot = rand(-1.5, 1.5)
        }
      } else {
        rot = rand(-1.5, 1.5)
      }
      el.style.width = size + 'px'
      el.style.height = Math.round((size * 4) / 3) + 'px'
      el.style.left = x + offX + 'px'
      el.style.top = y + offY + 'px'
      el.style.transform = `translate(-50%, -50%) rotate(${rot}deg) scale(0.04)`
      el.style.opacity = '0'
      const pic = pick()
      if (!pic) return          // 一张图都还没加载好：不生成、不显示，等就绪后再跟随
      const img = new Image()
      img.alt = ''
      img.draggable = false
      el.appendChild(img)
      // 未确认加载成功前整体隐藏（visibility），杜绝「黑底 + 右上角叉号」的破图占位
      el.style.visibility = 'hidden'
      stage.appendChild(el)
      const item = { el, done: false }
      active.push(item)
      const drop = () => {
        item.done = true
        el.remove()
        const i = active.indexOf(item)
        if (i !== -1) active.splice(i, 1)
      }
      const startIn = () => {
        if (item.done) return
        if (!img.complete || !img.naturalWidth) {
          drop()               // 仍未真的加载成功 → 直接丢弃，绝不显示坏图
          return
        }
        el.style.visibility = 'visible'
        // 入场：从鼠标中心由小到大缩放出现（强制 reflow 确保过渡从初始态开始）
        void el.offsetWidth
        el.style.transition = 'transform 0.8s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease-out'
        el.style.transform = `translate(-50%, -50%) rotate(${rot}deg) scale(1)`
        el.style.opacity = '1'
      }
      img.onload = startIn
      img.onerror = drop
      img.src = pic.url
      // 离场：由大到小缩放消失
      schedule(() => {
        if (item.done) return
        el.style.transition = 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease-in'
        el.style.transform = `translate(-50%, -50%) rotate(${rot}deg) scale(0.04)`
        el.style.opacity = '0'
        schedule(() => {
          item.done = true
          el.remove()
          const i = active.indexOf(item)
          if (i !== -1) active.splice(i, 1)
        }, 480)
      }, 600)
    }

    const onMove = (e) => {
      const now = performance.now()
      if (now - lastMove < 30) return
      lastMove = now
      // 首次移动就立即开始加载封面（不等空闲回调），图片就绪后自然出现跟随效果
      if (!loaded.length) warm()
      spawn(e.clientX, e.clientY)
      lastX = e.clientX
      lastY = e.clientY
    }
    const onTouch = (e) => {
      const now = performance.now()
      if (now - lastMove < 30) return
      lastMove = now
      const t = e.touches[0]
      if (!loaded.length) warm()
      spawn(t.clientX, t.clientY)
      lastX = t.clientX
      lastY = t.clientY
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('touchmove', onTouch)
      if (preloadIdle !== null) {
        if (typeof cancelIdleCallback === 'function') cancelIdleCallback(preloadIdle)
        else window.clearTimeout(preloadIdle)
        preloadIdle = null
      }
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
      active.forEach((a) => {
        a.done = true
        a.el.remove()
      })
    }
  }, [works])

  // 进场动效播放完后彻底移除 animation，字标回到纯静态矢量渲染（无合成层残留，最锐利）
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    // 主动触发方圆体字体加载，配合 font-display:block 消除首屏字体闪变
    if (document.fonts && typeof document.fonts.load === 'function') {
      try {
        document.fonts.load('700 100px "AlimamaFangYuanTiVF"')
        document.fonts.load('900 100px "AlimamaFangYuanTiVF"')
      } catch { /* 忽略 */ }
    }
    const t = window.setTimeout(() => {
      const mark = stage.querySelector('.hero-intro__wordmark')
      if (mark) {
        mark.style.animation = 'none'
        mark.style.opacity = '1'
      }
    }, 1650)
    return () => window.clearTimeout(t)
  }, [])

  // 点击开屏（含导航栏区域）→ 淡出后进入作品瀑布流
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let closeTimer = null
    const close = () => {
      if (closeTimer !== null) return
      stage.classList.add('hero-intro--out')
      closeTimer = window.setTimeout(onDone, 1150)
    }
    stage.addEventListener('click', close)
    return () => {
      stage.removeEventListener('click', close)
      if (closeTimer !== null) window.clearTimeout(closeTimer)
    }
  }, [onDone])

  return (
    <div className="hero-intro" ref={stageRef} aria-hidden="false">
      <div className="hero-intro__title">
        <span className="hero-intro__wordmark">PORTFOLIO</span>
      </div>
    </div>
  )
}
