import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DataTable } from '../DataTable'
import type { Column } from '../DataTable'

interface Row { id: number; name: string }

const columns: Column<Row>[] = [
  { key: 'id', header: 'ID', render: (r) => r.id },
  { key: 'name', header: 'Nama', render: (r) => r.name },
]

describe('DataTable', () => {
  it('renders column headers', () => {
    render(<DataTable columns={columns} data={[]} keyExtractor={(r) => r.id} />)
    expect(screen.getByText('ID')).toBeTruthy()
    expect(screen.getByText('Nama')).toBeTruthy()
  })

  it('renders empty state', () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        keyExtractor={(r) => r.id}
        emptyText="Kosong"
      />
    )
    expect(screen.getByText('Kosong')).toBeTruthy()
  })

  it('renders data rows', () => {
    const data: Row[] = [{ id: 1, name: 'Artikel Pertama' }]
    render(<DataTable columns={columns} data={data} keyExtractor={(r) => r.id} />)
    expect(screen.getByText('Artikel Pertama')).toBeTruthy()
  })

  it('renders loading state', () => {
    render(<DataTable columns={columns} data={[]} keyExtractor={(r) => r.id} loading />)
    expect(screen.getByText('Memuat...')).toBeTruthy()
  })
})
