import React, { useState, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { tagsApi } from '@/api'
import type { Tag } from '@/api'
import { Input } from '@/components/ui/input'

interface Props {
  value: number[]
  onChange: (ids: number[]) => void
}

export function TagInput({ value, onChange }: Props) {
  const [input, setInput] = useState('')
  const qc = useQueryClient()
  const valueRef = useRef(value)
  valueRef.current = value

  const { data: allTags = [] } = useQuery({
    queryKey: ['tags', ''],
    queryFn: () => tagsApi.list(),
  })

  const { data: searchResults = [] } = useQuery({
    queryKey: ['tags', input],
    queryFn: () => tagsApi.list(input),
    enabled: input.length > 0,
  })

  // Merge allTags + searchResults so selected tags from search are always visible
  const knownTags: Tag[] = [...allTags]
  for (const t of searchResults) {
    if (!knownTags.some((k) => k.tag_id === t.tag_id)) knownTags.push(t)
  }

  const selectedTags = knownTags.filter((t) => value.includes(t.tag_id))
  const suggestions = input.length > 0
    ? searchResults.filter((t) => !value.includes(t.tag_id))
    : []

  const addTag = (tag: Tag) => {
    if (!valueRef.current.includes(tag.tag_id)) {
      onChange([...valueRef.current, tag.tag_id])
    }
    setInput('')
  }

  const removeTag = (id: number) => {
    onChange(value.filter((v) => v !== id))
  }

  const addTagByName = async (name: string, currentIds: number[]): Promise<number[]> => {
    const trimmed = name.trim()
    if (!trimmed) return currentIds
    // Check in merged known tags first
    const existing = knownTags.find((t) => t.name.toLowerCase() === trimmed.toLowerCase())
    if (existing) {
      return currentIds.includes(existing.tag_id) ? currentIds : [...currentIds, existing.tag_id]
    }
    // Also try a fresh API search before creating
    try {
      const found = await tagsApi.list(trimmed)
      const match = found.find((t) => t.name.toLowerCase() === trimmed.toLowerCase())
      if (match) {
        qc.setQueryData<Tag[]>(['tags', ''], (prev = []) =>
          prev.some((t) => t.tag_id === match.tag_id) ? prev : [...prev, match]
        )
        return currentIds.includes(match.tag_id) ? currentIds : [...currentIds, match.tag_id]
      }
      const newTag = await tagsApi.create({ name: trimmed })
      // Add to cache so it appears immediately in selectedTags
      qc.setQueryData<Tag[]>(['tags', ''], (prev = []) => [...prev, newTag])
      return [...currentIds, newTag.tag_id]
    } catch {
      return currentIds
    }
  }

  const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && input.trim()) {
      e.preventDefault()
      const parts = input.split(',').map((s) => s.trim()).filter(Boolean)
      let ids = [...valueRef.current]
      for (const part of parts) {
        ids = await addTagByName(part, ids)
      }
      onChange(ids)
      setInput('')
    }
    if (e.key === 'Backspace' && !input && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    if (val.endsWith(',')) {
      const parts = val.slice(0, -1).split(',').map((s) => s.trim()).filter(Boolean)
      if (parts.length > 0) {
        setInput('')
        ;(async () => {
          let ids = [...valueRef.current]
          for (const part of parts) {
            ids = await addTagByName(part, ids)
          }
          onChange(ids)
        })()
        return
      }
    }
    setInput(val)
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
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="Ketik tag, pisahkan dengan koma..."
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
