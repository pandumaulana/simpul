import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StatusBadge } from '../StatusBadge'

describe('StatusBadge', () => {
  it('renders draft badge', () => {
    render(<StatusBadge status="draft" />)
    expect(screen.getByText('Draft')).toBeTruthy()
  })

  it('renders publish badge', () => {
    render(<StatusBadge status="publish" />)
    expect(screen.getByText('Publish')).toBeTruthy()
  })

  it('renders pending badge', () => {
    render(<StatusBadge status="pending" />)
    expect(screen.getByText('Pending')).toBeTruthy()
  })

  it('renders unknown status as-is', () => {
    render(<StatusBadge status="unknown_status" />)
    expect(screen.getByText('unknown_status')).toBeTruthy()
  })
})
