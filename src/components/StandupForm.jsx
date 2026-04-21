import { useEffect, useMemo, useState } from 'react'
import { supabase, todayISO } from '../lib/supabase'
import ImageUploader from './ImageUploader'
import RichEditor from './RichEditor'

const emptyState = () => ({
  entry_date: todayISO(),
  yesterday: '',
  today: '',
  blockers: '',
  image_paths: [],
})

function fmtDateLong(iso) {
  try {
    return new Date(iso + 'T00:00:00').toLocaleDateString('tr-TR', {
      weekday: 'long', day: '2-digit', month: 'long',
    })
  } catch { return iso }
}

function IconSun(props) { return (<svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>) }
function IconTarget(props) { return (<svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>) }
function IconAlert(props) { return (<svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>) }

export default function StandupForm({ user, entries, onSaved, editing, onCancelEdit }) {
  const [form, setForm] = useState(emptyState())
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState(null)
  const [ok, setOk] = useState(false)

  useEffect(() => {
    if (editing) {
      setForm({
        entry_date: editing.entry_date,
        yesterday: editing.yesterday || '',
        today: editing.today || '',
        blockers: editing.blockers || '',
        image_paths: editing.image_paths || [],
      })
    } else {
      setForm(emptyState())
    }
    setErr(null); setOk(false)
  }, [editing])

  const lastPrevious = useMemo(() => {
    if (!entries?.length) return null
    return entries.find((e) => e.entry_date !== form.entry_date) || null
  }, [entries, form.entry_date])

  const isToday = form.entry_date === todayISO()

  function copyFromLast() {
    if (!lastPrevious) return
    setForm((f) => ({ ...f, yesterday: lastPrevious.today || f.yesterday }))
  }

  function patch(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }
  function addUploadedPath(path) {
    setForm((f) => ({ ...f, image_paths: [...(f.image_paths || []), path] }))
  }

  async function save(e) {
    e?.preventDefault?.()
    setSaving(true); setErr(null); setOk(false)
    try {
      const payload = {
        user_id: user.id,
        entry_date: form.entry_date,
        yesterday: form.yesterday,
        today: form.today,
        blockers: form.blockers,
        image_paths: form.image_paths,
      }
      if (editing) {
        const { data, error } = await supabase
          .from('standups').update(payload).eq('id', editing.id).select().single()
        if (error) throw error
        onSaved(data, { mode: 'update' })
      } else {
        const { data, error } = await supabase
          .from('standups').upsert(payload, { onConflict: 'user_id,entry_date' }).select().single()
        if (error) throw error
        onSaved(data, { mode: 'upsert' })
      }
      setOk(true)
      if (!editing) setForm(emptyState())
      setTimeout(() => setOk(false), 1800)
    } catch (e2) {
      setErr(e2.message || 'Kaydetme hatası')
    } finally {
      setSaving(false)
    }
  }

  function onKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') save(e)
  }

  const entryKey = editing?.id || `draft-${form.entry_date}`

  return (
    <form onSubmit={save} onKeyDown={onKeyDown} className="card space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              {editing ? 'Kaydı Düzenle' : isToday ? 'Bugünün standup\'ı' : 'Yeni kayıt'}
            </h2>
            {isToday && !editing && <span className="chip bg-indigo-50 text-indigo-700 border-indigo-200">Bugün</span>}
            {editing && <span className="chip bg-amber-50 text-amber-700 border-amber-200">Düzenleniyor</span>}
          </div>
          <p className="text-sm text-slate-500 mt-0.5">{fmtDateLong(form.entry_date)}</p>
        </div>
        <input
          type="date"
          className="input w-auto text-xs py-1.5"
          value={form.entry_date}
          onChange={(e) => patch('entry_date', e.target.value)}
        />
      </div>

      {!editing && lastPrevious && (
        <button
          type="button"
          onClick={copyFromLast}
          className="w-full flex items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-3 py-2 text-left text-xs text-slate-600 hover:bg-slate-50"
        >
          <span className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
              <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
            Son kaydın "Bugün"ünü buraya doldur
          </span>
          <span className="text-slate-400">{lastPrevious.entry_date}</span>
        </button>
      )}

      <div className="space-y-5">
        <Field dot="bg-emerald-500" color="text-emerald-700" icon={<IconSun className="h-3.5 w-3.5" />} label="Dün ne yaptım">
          <RichEditor
            value={form.yesterday}
            onChange={(v) => patch('yesterday', v)}
            placeholder="- Tamamladığın işler. Cmd+V ile ekran görüntüsü yapıştırabilirsin."
            userId={user.id} entryKey={entryKey}
            onUploadPath={addUploadedPath}
          />
        </Field>

        <Field dot="bg-indigo-500" color="text-indigo-700" icon={<IconTarget className="h-3.5 w-3.5" />} label="Bugün ne yapacağım">
          <RichEditor
            value={form.today}
            onChange={(v) => patch('today', v)}
            placeholder="- Odaklanacağın ilk iş..."
            userId={user.id} entryKey={entryKey}
            onUploadPath={addUploadedPath}
          />
        </Field>

        <Field dot="bg-amber-500" color="text-amber-700" icon={<IconAlert className="h-3.5 w-3.5" />} label="Blocker (opsiyonel)">
          <RichEditor
            value={form.blockers}
            onChange={(v) => patch('blockers', v)}
            placeholder="Seni yavaşlatan bir şey..."
            userId={user.id} entryKey={entryKey}
            onUploadPath={addUploadedPath}
          />
        </Field>

        <div>
          <div className="section-head text-slate-500 mb-2">
            <span className="section-dot bg-slate-400" />
            Galeri (ekli görseller)
          </div>
          <ImageUploader
            userId={user.id}
            entryKey={entryKey}
            paths={form.image_paths}
            onChange={(p) => patch('image_paths', p)}
          />
        </div>
      </div>

      {err && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{err}</p>}

      <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100">
        <p className="text-[11px] text-slate-400 flex items-center gap-1 pt-3">
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 border border-slate-200">⌘/Ctrl</kbd>
          <span>+</span>
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 border border-slate-200">Enter</kbd>
          <span>ile kaydet</span>
        </p>
        <div className="flex items-center gap-2 pt-3">
          {editing && <button type="button" onClick={onCancelEdit} className="btn-ghost">İptal</button>}
          {ok && <span className="text-xs text-emerald-600 font-medium">Kaydedildi</span>}
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Kaydediliyor...' : editing ? 'Güncelle' : 'Kaydet'}
          </button>
        </div>
      </div>
    </form>
  )
}

function Field({ dot, color, icon, label, children }) {
  return (
    <div>
      <div className={`section-head mb-1.5 ${color}`}>
        <span className={`section-dot ${dot}`} />
        <span className="flex items-center gap-1.5">
          {icon}
          {label}
        </span>
      </div>
      {children}
    </div>
  )
}
