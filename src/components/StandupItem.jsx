import { supabase, BUCKET, todayISO } from '../lib/supabase'

function publicUrl(path) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

function fmtDay(iso) {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('tr-TR', { day: '2-digit' }) }
  catch { return iso.slice(8, 10) }
}
function fmtMonth(iso) {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('tr-TR', { month: 'short' }) }
  catch { return '' }
}
function fmtWeekday(iso) {
  try { return new Date(iso + 'T00:00:00').toLocaleDateString('tr-TR', { weekday: 'long' }) }
  catch { return '' }
}

function relativeLabel(iso) {
  const today = todayISO()
  if (iso === today) return 'Bugün'
  const d1 = new Date(today + 'T00:00:00')
  const d2 = new Date(iso + 'T00:00:00')
  const diff = Math.round((d1 - d2) / 86400000)
  if (diff === 1) return 'Dün'
  if (diff > 1 && diff < 7) return `${diff} gün önce`
  return null
}

function looksLikeHtml(s) {
  return typeof s === 'string' && /<(p|ul|ol|li|strong|em|h\d|img|mark|pre|code|blockquote|br)\b/i.test(s)
}
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
function textToHtml(s) {
  const escaped = escapeHtml(s).replace(/\n/g, '<br/>')
  return `<p>${escaped}</p>`
}

function RichContent({ html, empty }) {
  const isEmpty = !html || html.replace(/<[^>]*>/g, '').trim() === ''
  if (isEmpty) return null
  const finalHtml = looksLikeHtml(html) ? html : textToHtml(html)
  return (
    <div
      className="prose-dailly"
      dangerouslySetInnerHTML={{ __html: finalHtml }}
    />
  )
}

function Section({ title, html, dot, color, icon }) {
  const isEmpty = !html || html.replace(/<[^>]*>/g, '').trim() === ''
  if (isEmpty) return null
  return (
    <div>
      <div className={`section-head mb-1.5 ${color}`}>
        <span className={`section-dot ${dot}`} />
        <span className="flex items-center gap-1.5">{icon}{title}</span>
      </div>
      <RichContent html={html} />
    </div>
  )
}

const Sun = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
const Tgt = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
const Alt = (p) => <svg {...p} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>

function extractInlineImagePaths(entry) {
  const html = `${entry.yesterday || ''}${entry.today || ''}${entry.blockers || ''}`
  const set = new Set()
  const inline = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/g)].map((m) => m[1])
  const gallery = new Set(entry.image_paths || [])
  for (const path of entry.image_paths || []) {
    const galUrl = publicUrl(path)
    if (inline.includes(galUrl)) continue
  }
  return { hasInline: inline.length > 0, gallery }
}

export default function StandupItem({ entry, onEdit, onDelete }) {
  const rel = relativeLabel(entry.entry_date)
  const isToday = entry.entry_date === todayISO()
  const { hasInline } = extractInlineImagePaths(entry)

  // Galeri gorselleri: yalnizca HTML'de gecmeyenleri ayri grid olarak goster
  const inlineSrcSet = new Set(
    [`${entry.yesterday || ''}${entry.today || ''}${entry.blockers || ''}`]
      .flatMap((h) => [...h.matchAll(/<img[^>]+src=["']([^"']+)["']/g)].map((m) => m[1]))
  )
  const galleryOnly = (entry.image_paths || []).filter((p) => !inlineSrcSet.has(publicUrl(p)))

  return (
    <article className="group card hover:shadow-md transition-shadow">
      <div className="flex items-start gap-4">
        <div className={`shrink-0 w-14 rounded-xl border text-center py-1.5 ${
          isToday ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-slate-50 border-slate-200 text-slate-700'
        }`}>
          <div className="text-[10px] uppercase tracking-wide font-semibold opacity-80">{fmtMonth(entry.entry_date)}</div>
          <div className="text-xl font-bold leading-none">{fmtDay(entry.entry_date)}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-slate-900 capitalize">{fmtWeekday(entry.entry_date)}</h3>
            {rel && <span className="chip">{rel}</span>}
          </div>
          <div className="mt-3 space-y-4">
            <Section title="Dün" html={entry.yesterday} dot="bg-emerald-500" color="text-emerald-700" icon={<Sun className="h-3.5 w-3.5" />} />
            <Section title="Bugün" html={entry.today} dot="bg-indigo-500" color="text-indigo-700" icon={<Tgt className="h-3.5 w-3.5" />} />
            <Section title="Blocker" html={entry.blockers} dot="bg-amber-500" color="text-amber-700" icon={<Alt className="h-3.5 w-3.5" />} />
            {galleryOnly.length > 0 && (
              <div>
                <div className="section-head mb-1.5 text-slate-500">
                  <span className="section-dot bg-slate-400" />
                  Galeri
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {galleryOnly.map((p) => (
                    <a key={p} href={publicUrl(p)} target="_blank" rel="noreferrer" className="group/img">
                      <img
                        src={publicUrl(p)} alt=""
                        className="h-24 w-full rounded-lg object-cover border border-slate-200 transition group-hover/img:brightness-95"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <button className="btn-ghost text-xs" onClick={() => onEdit(entry)}>Düzenle</button>
            <button className="btn-danger text-xs" onClick={() => onDelete(entry)}>Sil</button>
          </div>
        </div>
      </div>
    </article>
  )
}
