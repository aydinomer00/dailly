import StandupItem from './StandupItem'

export default function StandupList({ entries, loading, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="flex gap-4">
              <div className="h-14 w-14 rounded-xl bg-slate-200/70" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-1/3 rounded bg-slate-200/70" />
                <div className="h-3 w-full rounded bg-slate-200/70" />
                <div className="h-3 w-5/6 rounded bg-slate-200/70" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }
  if (!entries.length) {
    return (
      <div className="card text-center py-10">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 grid place-items-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-slate-400">
            <rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>
          </svg>
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">Henüz kayıt yok</h3>
        <p className="mt-1 text-xs text-slate-500">İlk standup'ını yukarıdan ekle, geçmiş burada görünecek.</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {entries.map((e) => (
        <StandupItem key={e.id} entry={e} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </div>
  )
}
