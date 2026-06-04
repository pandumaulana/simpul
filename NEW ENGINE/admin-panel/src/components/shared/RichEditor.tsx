import { useEditor, EditorContent } from '@tiptap/react'
import { StarterKit } from '@tiptap/starter-kit'
import { Image } from '@tiptap/extension-image'
import { Link } from '@tiptap/extension-link'
import { Placeholder } from '@tiptap/extension-placeholder'
import { useEffect, useCallback } from 'react'

interface Props {
  value: string
  onChange: (html: string) => void
  placeholder?: string
}

type Level = 1 | 2 | 3 | 4

const btnBase: React.CSSProperties = {
  padding: '3px 8px',
  fontSize: 12,
  border: '1px solid var(--sidebar-border)',
  borderRadius: 4,
  background: 'transparent',
  cursor: 'pointer',
  color: 'var(--sidebar-text-active)',
  lineHeight: 1.4,
}

const btnActive: React.CSSProperties = {
  ...btnBase,
  background: 'var(--sidebar-border)',
  fontWeight: 700,
}

export function RichEditor({ value, onChange, placeholder = 'Tulis konten artikel...' }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      Image.configure({ inline: false }),
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: 'noopener noreferrer' } }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    if (current !== value) {
      editor.commands.setContent(value)
    }
  }, [value])

  const setLink = useCallback(() => {
    if (!editor) return
    const prev = editor.getAttributes('link').href ?? ''
    const url = window.prompt('URL link:', prev)
    if (url === null) return
    if (url === '') {
      editor.chain().focus().unsetLink().run()
    } else {
      editor.chain().focus().setLink({ href: url }).run()
    }
  }, [editor])

  const insertImage = useCallback(() => {
    if (!editor) return
    const url = window.prompt('URL gambar:')
    if (url) editor.chain().focus().setImage({ src: url }).run()
  }, [editor])

  if (!editor) return null

  const btn = (active: boolean) => (active ? btnActive : btnBase)

  return (
    <div style={{ border: '1px solid var(--sidebar-border)', borderRadius: 8, overflow: 'hidden' }}>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 4,
          padding: '8px 10px',
          borderBottom: '1px solid var(--sidebar-border)',
          background: 'var(--sidebar-label-bg)',
        }}
      >
        {/* Heading */}
        {([2, 3, 4] as Level[]).map((level) => (
          <button
            key={level}
            type="button"
            style={btn(editor.isActive('heading', { level }))}
            onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
            title={`Heading ${level}`}
          >
            H{level}
          </button>
        ))}

        <span style={{ width: 1, background: 'var(--sidebar-border)', margin: '0 4px' }} />

        <button type="button" style={btn(editor.isActive('bold'))} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold"><b>B</b></button>
        <button type="button" style={btn(editor.isActive('italic'))} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic"><i>I</i></button>
        <button type="button" style={btn(editor.isActive('strike'))} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough"><s>S</s></button>
        <button type="button" style={btn(editor.isActive('code'))} onClick={() => editor.chain().focus().toggleCode().run()} title="Inline code" >{`<>`}</button>

        <span style={{ width: 1, background: 'var(--sidebar-border)', margin: '0 4px' }} />

        <button type="button" style={btn(editor.isActive('bulletList'))} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">• List</button>
        <button type="button" style={btn(editor.isActive('orderedList'))} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list">1. List</button>
        <button type="button" style={btn(editor.isActive('blockquote'))} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Blockquote">"</button>
        <button type="button" style={btn(editor.isActive('codeBlock'))} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code block">{'{ }'}</button>

        <span style={{ width: 1, background: 'var(--sidebar-border)', margin: '0 4px' }} />

        <button type="button" style={btn(editor.isActive('link'))} onClick={setLink} title="Link">🔗</button>
        <button type="button" style={btnBase} onClick={insertImage} title="Insert image">🖼</button>
        <button type="button" style={btnBase} onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal rule">—</button>

        <span style={{ width: 1, background: 'var(--sidebar-border)', margin: '0 4px' }} />

        <button type="button" style={btnBase} onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo">↩</button>
        <button type="button" style={btnBase} onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo">↪</button>
      </div>

      {/* Editor area */}
      <EditorContent
        editor={editor}
        style={{ minHeight: 420, padding: '16px 20px', background: 'var(--topbar-bg)' }}
      />
    </div>
  )
}
