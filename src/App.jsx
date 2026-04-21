import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { supabase, BUCKET, todayISO } from './lib/supabase'
import AuthForm from './components/AuthForm'
import TopBar from './components/TopBar'
import StandupForm from './components/StandupForm'
import StandupList from './components/StandupList'

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="h-full flex items-center justify-center text-sm text-slate-500">Yükleniyor...</div>
  }
  if (!user) return <AuthForm />
  return <Dashboard user={user} />
}

function computeStreak(entries) {
  if (!entries?.length) return 0
  const set = new Set(entries.map((e) => e.entry_date))
  let streak = 0
  const d = new Date(todayISO() + 'T00:00:00')
  while (true) {
    const iso = d.toISOString().slice(0, 10)
    if (set.has(iso)) {
      streak += 1
      d.setDate(d.getDate() - 1)
    } else {
      if (streak === 0 && iso === todayISO()) {
        d.setDate(d.getDate() - 1)
        continue
      }
      break
    }
  }
  return streak
}

function Dashboard({ user }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [err, setErr] = useState(null)

  const load = useCallback(async () => {
    setLoading(true); setErr(null)
    const { data, error } = await supabase
      .from('standups')
      .select('*')
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) setErr(error.message)
    else setEntries(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const streak = useMemo(() => computeStreak(entries), [entries])

  function handleSaved(saved) {
    setEntries((prev) => {
      const without = prev.filter((e) => e.id !== saved.id)
      const next = [saved, ...without]
      next.sort((a, b) => (a.entry_date < b.entry_date ? 1 : a.entry_date > b.entry_date ? -1 : 0))
      return next
    })
    setEditing(null)
  }

  async function handleDelete(entry) {
    if (!confirm(`${entry.entry_date} kaydı silinsin mi?`)) return
    const prev = entries
    setEntries((cur) => cur.filter((e) => e.id !== entry.id))
    try {
      if (entry.image_paths?.length) {
        await supabase.storage.from(BUCKET).remove(entry.image_paths)
      }
      const { error } = await supabase.from('standups').delete().eq('id', entry.id)
      if (error) throw error
      if (editing?.id === entry.id) setEditing(null)
    } catch (e) {
      setErr(e.message || 'Silme hatası')
      setEntries(prev)
    }
  }

  return (
    <div className="min-h-full">
      <TopBar user={user} streak={streak} total={entries.length} />
      <main className="max-w-xl mx-auto px-4 py-5 space-y-6">
        <StandupForm
          user={user}
          entries={entries}
          editing={editing}
          onSaved={handleSaved}
          onCancelEdit={() => setEditing(null)}
        />

        {err && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{err}</p>}

        <section>
          <div className="flex items-end justify-between px-1 mb-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">Geçmiş</h2>
              <p className="text-xs text-slate-500">En yeni üstte</p>
            </div>
            <span className="chip">{entries.length} kayıt</span>
          </div>
          <StandupList
            entries={entries}
            loading={loading}
            onEdit={(e) => {
              setEditing(e)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onDelete={handleDelete}
          />
        </section>

        <footer className="py-10 text-center text-xs text-slate-400">
          Dailly · her gün küçük bir iz bırak
        </footer>
      </main>
    </div>
  )
}
