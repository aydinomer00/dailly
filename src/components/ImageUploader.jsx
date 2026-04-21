import { useRef, useState } from 'react'
import { supabase, BUCKET } from '../lib/supabase'

export default function ImageUploader({ userId, entryKey, paths, onChange }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState(null)

  function publicUrl(path) {
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
  }

  async function handleFiles(e) {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setUploading(true); setErr(null)
    try {
      const uploaded = []
      for (const file of files) {
        const clean = file.name.replace(/[^\w.\-]+/g, '_')
        const path = `${userId}/${entryKey}/${Date.now()}-${clean}`
        const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
          cacheControl: '3600', upsert: false, contentType: file.type,
        })
        if (error) throw error
        uploaded.push(path)
      }
      onChange([...(paths || []), ...uploaded])
    } catch (e2) {
      setErr(e2.message || 'Yükleme hatası')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function removeAt(idx) {
    const path = paths[idx]
    try {
      await supabase.storage.from(BUCKET).remove([path])
    } catch {
      // hata olsa bile UI'dan kaldir
    }
    const next = paths.filter((_, i) => i !== idx)
    onChange(next)
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn-ghost border border-slate-200"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? 'Yükleniyor...' : 'Görsel ekle'}
        </button>
        <input
          ref={inputRef} type="file" accept="image/*" multiple
          className="hidden" onChange={handleFiles}
        />
      </div>
      {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
      {paths?.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {paths.map((p, i) => (
            <div key={p} className="relative group">
              <a href={publicUrl(p)} target="_blank" rel="noreferrer">
                <img src={publicUrl(p)} alt="" className="h-24 w-full rounded-lg object-cover border border-slate-200" />
              </a>
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="absolute top-1 right-1 rounded-md bg-white/90 px-1.5 py-0.5 text-[11px] font-medium text-red-600 opacity-0 group-hover:opacity-100 focus:opacity-100 shadow"
              >
                Kaldır
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
