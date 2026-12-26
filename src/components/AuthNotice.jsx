import { useEffect, useState } from 'react'
import { useCloudStatus, useEditing, reAuth, setEditing, setAuthIssue } from '../lib/edits'

// 后台鉴权异常提示条：会话过期 / Worker 的 GitHub 令牌失效 / 被防火墙拦截时，
// 就地给出说明和密码输入框，让用户直接重登恢复，不再把后台面板关掉。
const COPY = {
  expired: {
    title: '后台登录已过期',
    desc: '输入后台密码即可继续，当前的编辑内容不会丢失。',
  },
  'token-invalid': {
    title: '后台密钥失效',
    desc: '后台服务用的 GitHub 令牌已失效，现在保存会失败。请在 Cloudflare 更新令牌，之后点「重新登录」即可恢复。',
  },
  blocked: {
    title: '请求被拦截（403）',
    desc: '可能是网络防火墙或跨域白名单限制。请先重输一次密码重试，仍失败请检查 Cloudflare 设置。',
  },
}

export default function AuthNotice() {
  const status = useCloudStatus()
  const editing = useEditing()
  const issue = status.authIssue
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    setPw('')
    setErr('')
    setBusy(false)
    setHidden(false)
  }, [issue])

  useEffect(() => {
    if (editing) setHidden(false)
  }, [editing])

  if (!issue || !editing || hidden) return null
  const copy = COPY[issue] || COPY.expired

  const submit = async () => {
    if (busy || !pw.trim()) return
    setBusy(true)
    setErr('')
    const r = await reAuth(pw)
    setBusy(false)
    if (r === 'ok') {
      setPw('')
      return
    }
    if (r === 'wrong') {
      setErr('密码不正确，请重试')
      setPw('')
    } else if (r === 'network') {
      setErr('连不上安全服务器，请检查网络后重试')
    } else if (r === 'not-enabled') {
      setErr('服务端未启用密码登录（ADMIN_PASSWORD 未配置），需要先在 Cloudflare 配置')
    }
  }

  return (
    <div className={'authnoti authnoti--' + issue} role="alert">
      <div className="authnoti__head">
        <strong className="authnoti__title">{copy.title}</strong>
        <button
          className="authnoti__x"
          title="稍后处理"
          onClick={() => setHidden(true)}
          aria-label="稍后处理"
        >
          ×
        </button>
      </div>
      <p className="authnoti__desc">{copy.desc}</p>
      <div className="authnoti__row">
        <input
          type="password"
          className="authnoti__input"
          placeholder="输入后台密码"
          autoFocus
          value={pw}
          onChange={(e) => {
            setPw(e.target.value)
            setErr('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
            if (e.key === 'Escape') setHidden(true)
          }}
        />
        <button className="authnoti__ok" onClick={submit} disabled={busy || !pw.trim()}>
          {busy ? '验证中…' : '重新登录'}
        </button>
      </div>
      {err && <em className="authnoti__err">{err}</em>}
      <div className="authnoti__foot">
        <button
          className="authnoti__quit"
          onClick={() => {
            setAuthIssue('')
            setEditing(false)
          }}
        >
          退出后台
        </button>
      </div>
    </div>
  )
}