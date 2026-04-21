import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AuthForm() {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMsg(null)
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        if (data.session) {
          // giris dogrudan yapildi
        } else {
          setMsg({
            type: 'ok',
            text: 'Kayıt alındı. E-posta doğrulaması açıksa gelen kutunu kontrol et; doğrulamayı kapattıysan doğrudan giriş yapabilirsin.',
          })
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err) {
      setMsg({ type: 'err', text: err?.message || 'Bir hata oluştu' })
    } finally {
      setLoading(false)
    }
  }

  async function sendMagicLink() {
    if (!email) {
      setMsg({ type: 'err', text: 'Magic link için önce e-posta gir.' })
      return
    }
    setLoading(true); setMsg(null)
    try {
      const { error } = await supabase.auth.signInWithOtp({ email })
      if (error) throw error
      setMsg({ type: 'ok', text: 'Giriş bağlantısı e-postana gönderildi.' })
    } catch (err) {
      setMsg({ type: 'err', text: err?.message || 'Gönderilemedi' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-full w-full bg-gradient-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-slate-900 text-white grid place-items-center shadow-lg shadow-slate-900/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <rect x="3" y="4" width="18" height="18" rx="3" />
              <path d="M16 2v4M8 2v4M3 10h18" />
              <path d="M8 15h5" />
            </svg>
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">Dailly</h1>
          <p className="text-sm text-slate-500">Kişisel daily standup günlüğü</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/80 backdrop-blur p-5 shadow-xl shadow-slate-900/[0.04]">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 mb-5">
            {[
              { id: 'signin', label: 'Giriş' },
              { id: 'signup', label: 'Kayıt Ol' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setMode(t.id); setMsg(null) }}
                className={`py-2 text-sm font-medium rounded-lg transition ${
                  mode === t.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">E-posta</label>
              <div className="relative mt-1">
                <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
                <input
                  type="email" required autoFocus autoComplete="email"
                  className="input pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="label">Şifre</label>
              <div className="relative mt-1">
                <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                <input
                  type={showPw ? 'text' : 'password'}
                  required minLength={6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  className="input pl-9 pr-16"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="en az 6 karakter"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-900 px-2 py-1 rounded-md"
                >
                  {showPw ? 'Gizle' : 'Göster'}
                </button>
              </div>
            </div>

            {msg && (
              <div
                className={`text-xs rounded-lg px-3 py-2 border ${
                  msg.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {msg.text}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full h-10">
              {loading ? 'Bekleyin...' : mode === 'signup' ? 'Hesap Oluştur' : 'Giriş Yap'}
            </button>
          </form>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-2 text-[11px] uppercase tracking-wider text-slate-400">veya</span>
            </div>
          </div>

          <button
            type="button"
            onClick={sendMagicLink}
            disabled={loading}
            className="btn-ghost w-full h-10 border border-slate-200"
          >
            E-posta ile magic link gönder
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Girdiğin bilgiler yalnızca Supabase hesabında saklanır.
        </p>
      </div>
    </div>
  )
}
