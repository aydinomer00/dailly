import { useEditor, EditorContent } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Link from '@tiptap/extension-link'
import { useEffect, useRef, useState } from 'react'
import { supabase, BUCKET } from '../lib/supabase'

const HL_COLORS = [
  { id: 'yellow', bg: '#fef08a' },
  { id: 'green', bg: '#bbf7d0' },
  { id: 'blue', bg: '#bfdbfe' },
  { id: 'pink', bg: '#fbcfe8' },
]

export default function RichEditor({
  value, onChange, placeholder,
  userId, entryKey, onUploadPath,
}) {
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  async function uploadImage(file) {
    const clean = (file.name || 'paste').replace(/[^\w.\-]+/g, '_')
    const path = `${userId}/${entryKey}/inline/${Date.now()}-${clean}`
    setUploading(true)
    try {
      const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
        cacheControl: '3600', upsert: false, contentType: file.type || 'image/png',
      })
      if (error) throw error
      const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
      onUploadPath?.(path)
      return url
    } finally {
      setUploading(false)
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Highlight.configure({ multicolor: true }),
      Image.configure({ inline: false, allowBase64: false }),
      Link.configure({ openOnClick: true, autolink: true, linkOnPaste: true }),
      Placeholder.configure({ placeholder: placeholder || 'Yazmaya başla...' }),
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class: 'prose-dailly focus:outline-none min-h-[84px]',
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items
        if (!items) return false
        for (const item of items) {
          if (item.type && item.type.startsWith('image/')) {
            const file = item.getAsFile()
            if (file) {
              event.preventDefault()
              uploadImage(file).then((url) => {
                editor?.chain().focus().setImage({ src: url }).run()
              }).catch(() => {})
              return true
            }
          }
        }
        return false
      },
      handleDrop: (view, event, slice, moved) => {
        if (moved) return false
        const files = Array.from(event.dataTransfer?.files || [])
          .filter((f) => f.type.startsWith('image/'))
        if (!files.length) return false
        event.preventDefault()
        files.forEach((file) => {
          uploadImage(file).then((url) => {
            editor?.chain().focus().setImage({ src: url }).run()
          }).catch(() => {})
        })
        return true
      },
    },
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML())
    },
  })

  // dis kaynaktan value degisirse (editing gibi) editore yansit
  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    if ((value || '') !== current) {
      editor.commands.setContent(value || '', false)
    }
  }, [value, editor])

  if (!editor) return null

  function pickFile() {
    fileInputRef.current?.click()
  }
  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const url = await uploadImage(file)
      editor.chain().focus().setImage({ src: url }).run()
    } catch {}
  }

  const isActive = (type, attrs) => editor.isActive(type, attrs)

  return (
    <div className="rounded-lg border border-slate-200 bg-white focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200 transition">
      <Toolbar
        editor={editor}
        isActive={isActive}
        onImage={pickFile}
        uploading={uploading}
      />
      {editor && (
        <BubbleMenu editor={editor} tippyOptions={{ duration: 120 }} className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
          <TbBtn active={isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Kalın (Cmd+B)">
            <b>B</b>
          </TbBtn>
          <TbBtn active={isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="İtalik (Cmd+I)">
            <i>I</i>
          </TbBtn>
          {HL_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().toggleHighlight({ color: c.bg }).run()}
              className={`h-6 w-6 rounded border ${isActive('highlight', { color: c.bg }) ? 'border-slate-500' : 'border-slate-200'}`}
              style={{ backgroundColor: c.bg }}
              title="Fosforlu kalem"
              aria-label="Fosforlu kalem"
            />
          ))}
        </BubbleMenu>
      )}
      <div className="px-3 py-2">
        <EditorContent editor={editor} />
      </div>
      <input
        ref={fileInputRef} type="file" accept="image/*"
        className="hidden" onChange={onFile}
      />
    </div>
  )
}

function Toolbar({ editor, isActive, onImage, uploading }) {
  const chain = () => editor.chain().focus()
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-100 px-1.5 py-1">
      <TbBtn active={isActive('bold')} onClick={() => chain().toggleBold().run()} title="Kalın">
        <IconBold />
      </TbBtn>
      <TbBtn active={isActive('italic')} onClick={() => chain().toggleItalic().run()} title="İtalik">
        <IconItalic />
      </TbBtn>
      <TbBtn active={isActive('strike')} onClick={() => chain().toggleStrike().run()} title="Üstü çizili">
        <IconStrike />
      </TbBtn>
      <TbDiv />
      <TbBtn active={isActive('bulletList')} onClick={() => chain().toggleBulletList().run()} title="Madde listesi">
        <IconBullet />
      </TbBtn>
      <TbBtn active={isActive('orderedList')} onClick={() => chain().toggleOrderedList().run()} title="Numaralı liste">
        <IconOrdered />
      </TbBtn>
      <TbBtn active={isActive('taskList')} onClick={() => chain().toggleTaskList().run()} title="Görev listesi">
        <IconCheck />
      </TbBtn>
      <TbDiv />
      <HighlightPicker editor={editor} isActive={isActive} />
      <TbBtn active={isActive('code')} onClick={() => chain().toggleCode().run()} title="Kod">
        <IconCode />
      </TbBtn>
      <TbBtn active={isActive('blockquote')} onClick={() => chain().toggleBlockquote().run()} title="Alıntı">
        <IconQuote />
      </TbBtn>
      <TbDiv />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onImage}
        className="h-7 px-2 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100 flex items-center gap-1"
        title="Görsel ekle (Cmd+V ile de yapıştırabilirsin)"
      >
        <IconImage />
        <span className="hidden sm:inline">{uploading ? 'Yükleniyor...' : 'Görsel'}</span>
      </button>
    </div>
  )
}

function HighlightPicker({ editor, isActive }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={`h-7 px-2 rounded-md text-xs font-medium flex items-center gap-1 ${isActive('highlight') ? 'bg-amber-100 text-amber-800' : 'text-slate-600 hover:bg-slate-100'}`}
        title="Fosforlu kalem"
      >
        <IconHighlight />
      </button>
      {open && (
        <div
          className="absolute z-30 mt-1 flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
          onMouseLeave={() => setOpen(false)}
        >
          {HL_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                editor.chain().focus().toggleHighlight({ color: c.bg }).run()
                setOpen(false)
              }}
              className={`h-6 w-6 rounded border ${isActive('highlight', { color: c.bg }) ? 'border-slate-500' : 'border-slate-200'}`}
              style={{ backgroundColor: c.bg }}
              aria-label={`Renk ${c.id}`}
            />
          ))}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              editor.chain().focus().unsetHighlight().run()
              setOpen(false)
            }}
            className="h-6 px-1.5 text-[11px] rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            Temizle
          </button>
        </div>
      )}
    </div>
  )
}

function TbBtn({ active, onClick, title, children }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={title}
      className={`h-7 min-w-[28px] px-1.5 rounded-md text-xs font-medium transition ${
        active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  )
}
function TbDiv() { return <div className="mx-1 h-4 w-px bg-slate-200" /> }

function IconBold() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M6 4h8a4 4 0 0 1 0 8H6z"/><path d="M6 12h9a4 4 0 0 1 0 8H6z"/></svg> }
function IconItalic() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg> }
function IconStrike() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/></svg> }
function IconBullet() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg> }
function IconOrdered() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg> }
function IconCheck() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> }
function IconHighlight() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="m9 11-6 6v3h3l6-6"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg> }
function IconCode() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg> }
function IconQuote() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M3 21c3 0 7-1 7-8V5H3v8h4"/><path d="M14 21c3 0 7-1 7-8V5h-7v8h4"/></svg> }
function IconImage() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg> }
