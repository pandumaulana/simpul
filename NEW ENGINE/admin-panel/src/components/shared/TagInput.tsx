import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { tagsApi } from '@/api'
import type { Tag } from '@/api'
import { Input } from '@/components/ui/input'

interface Props {
  value: number[]
  onChange: (ids: number[]) => void
}

export function TagInput({ value, onChange }: Props) {
  const [input, setInput] = useState('')

  const { data: allTags = [] } = useQuery({
    queryKey: ['tags', ''],
    queryFn: () => tagsApi.list(),
  })

  const { data: searchResults = [] } = useQuery({
    queryKey: ['tags', input],
    queryFn: () => tagsApi.list(input),
    enabled: input.length > 0,
  })

  const selectedTags = allTags.filter((t) => value.includes(t.tag_id))
  const suggestions = input.length > 0
    ? searchResults.filter((t) => !value.includes(t.tag_id))
    : []

  const addTag = (tag: Tag) => {
    if (!value.includes(tag.tag_id)) {
      onChange([...value, tag.tag_id])
    }
    setInput('')
  }

  const removeTag = (id: number) => {
    onChange(value.filter((v) => v !== id))
  }

  const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && input.trim()) {
      e.preventDefault()
      const existing = allTags.find(
        (t) => t.name.toLowerCase() === input.trim().toLowerCase(),
      )
      if (existing) {
        addTag(existing)
      } else {
        try {
          const newTag = await tagsApi.create({ name: input.trim() })
          onChange([...value, newTag.tag_id])
          setInput('')
        } catch {}
      }
    }
    if (e.key === 'Backspace' && !input && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      {selectedTags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
          {selectedTags.map((tag) => (
            <span
              key={tag.tag_id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: '#e2e8f0',
                borderRadius: 12,
                padding: '2px 8px',
                fontSize: 11,
                color: 'var(--sidebar-text-active)',
              }}
            >
              {tag.name}
              <button
                onClick={() => removeTag(tag.tag_id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, padding: 0, lineHeight: 1 }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <Input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ketik dan Enter untuk tambah tag..."
        style={{ height: 32, fontSize: 12 }}
      />

      {suggestions.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 4,
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
            zIndex: 10,
            maxHeight: 160,
            overflowY: 'auto',
          }}
        >
          {suggestions.map((tag) => (
            <button
              key={tag.tag_id}
              onClick={() => addTag(tag)}
              style={{
                display: 'block',
                width: '100%',
                padding: '6px 10px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 12,
                color: 'var(--sidebar-text-active)',
              }}
            >
              {tag.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
