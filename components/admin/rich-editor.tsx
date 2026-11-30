'use client'

import { useEffect, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2 } from 'lucide-react'
import { MediaPicker } from '@/components/admin/media-picker'

export function RichEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const [picker, setPicker] = useState(false)
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer' } } }),
      Image.configure({ HTMLAttributes: { loading: 'lazy' } }),
      Placeholder.configure({ placeholder: 'Start writing your story here…' }),
    ],
    content: value,
    editorProps: { attributes: { class: 'rich-body', 'aria-label': 'Post content' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  })
  // Keep the editor in sync if the parent loads different content (e.g. switching posts).
  useEffect(() => { if (editor && value !== (editor.isEmpty ? '' : editor.getHTML())) editor.commands.setContent(value, { emitUpdate: false }) }, [value, editor])
  const state = useEditorState({ editor, selector: ({ editor: e }) => e ? ({ bold: e.isActive('bold'), italic: e.isActive('italic'), h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }), ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), quote: e.isActive('blockquote'), link: e.isActive('link') }) : null })
  if (!editor) return <div className="rich-wrap"><div className="adm-hint" style={{ padding: 16 }}>Loading editor…</div></div>
  const btn = (active: boolean | undefined, label: string, run: () => void, icon: React.ReactNode) => <button type="button" className={`rich-btn${active ? ' is-on' : ''}`} aria-label={label} title={label} aria-pressed={Boolean(active)} onMouseDown={(e) => e.preventDefault()} onClick={run}>{icon}</button>
  function setLink() {
    const previous = editor!.getAttributes('link').href as string | undefined
    const url = window.prompt('Link address (leave empty to remove the link)', previous || 'https://')
    if (url === null) return
    if (!url.trim() || url.trim() === 'https://') { editor!.chain().focus().extendMarkRange('link').unsetLink().run(); return }
    editor!.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }
  return <div className="rich-wrap">
    <div className="rich-toolbar" role="toolbar" aria-label="Formatting">
      {btn(state?.bold, 'Bold', () => editor.chain().focus().toggleBold().run(), <Bold size={16} />)}
      {btn(state?.italic, 'Italic', () => editor.chain().focus().toggleItalic().run(), <Italic size={16} />)}
      <span className="rich-sep" />
      {btn(state?.h2, 'Heading', () => editor.chain().focus().toggleHeading({ level: 2 }).run(), <Heading2 size={16} />)}
      {btn(state?.h3, 'Subheading', () => editor.chain().focus().toggleHeading({ level: 3 }).run(), <Heading3 size={16} />)}
      <span className="rich-sep" />
      {btn(state?.ul, 'Bulleted list', () => editor.chain().focus().toggleBulletList().run(), <List size={16} />)}
      {btn(state?.ol, 'Numbered list', () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered size={16} />)}
      {btn(state?.quote, 'Quote', () => editor.chain().focus().toggleBlockquote().run(), <Quote size={16} />)}
      <span className="rich-sep" />
      {btn(state?.link, 'Link', setLink, <Link2 size={16} />)}
      {btn(false, 'Insert image', () => setPicker(true), <ImagePlus size={16} />)}
      <span className="rich-sep" />
      {btn(false, 'Undo', () => editor.chain().focus().undo().run(), <Undo2 size={16} />)}
      {btn(false, 'Redo', () => editor.chain().focus().redo().run(), <Redo2 size={16} />)}
    </div>
    <EditorContent editor={editor} />
    {picker && <MediaPicker onClose={() => setPicker(false)} onPick={(url, alt) => { editor.chain().focus().setImage({ src: url, alt: alt || '' }).run(); setPicker(false) }} />}
  </div>
}
