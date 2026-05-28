import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { articlesApi, type Article } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useAuthStore } from '@/stores'

const STATUS_TABS = [
  { label: 'Semua', value: '' },
  { label: 'Draft', value: 'draft' },
  { label: 'Pending', value: 'pending' },
  { label: 'Publish', value: 'publish' },
  { label: 'Archive', value: 'archive' },
]

const CAN_PUBLISH_ROLES = ['superadmin', 'admin', 'editor']

function getTransitions(status: string, role: string): string[] {
  const canPublish = CAN_PUBLISH_ROLES.includes(role)
  const map: Record<string, string[]> = {
    draft:   canPublish ? ['publish', 'pending'] : ['pending'],
    pending: canPublish ? ['publish', 'draft'] : ['draft'],
    publish: ['archive'],
    archive: [],
  }
  return map[status] ?? []
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Submit ke Pending',
  publish: 'Publish',
  draft:   'Kembalikan ke Draft',
  archive: 'Archive',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: '2-digit' })
}

export function ArticlesPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const role = user?.role ?? 'viewer'

  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null)
  const [cloningId, setCloningId] = useState<number | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['articles', { status: statusFilter, q: search, page }],
    queryFn: () => articlesApi.list({ status: statusFilter || undefined, q: search || undefined, page }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => articlesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['articles'] })
      setDeleteTarget(null)
    },
  })

  const changeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      articlesApi.changeStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['articles'] })
    },
  })

  const cloneMutation = useMutation({
    mutationFn: (id: number) => articlesApi.clone(id),
    onSuccess: (cloned) => {
      qc.invalidateQueries({ queryKey: ['articles'] })
      setCloningId(null)
      navigate({ to: '/articles/$articleId/edit', params: { articleId: String(cloned.post_id) } })
    },
    onError: () => setCloningId(null),
  })

  const handleSearch = () => {
    setSearch(searchInput)
    setPage(1)
  }

  const canDelete = ['superadmin', 'admin', 'editor'].includes(role)

  const columns: Column<Article>[] = [
    {
      key: 'title',
      header: 'Judul',
      render: (row) => (
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          {row.image ? (
            <img
              src={`${import.meta.env.VITE_STORAGE_URL ?? '/storage'}/${row.image}`}
              alt=""
              style={{ width: 56, height: 40, objectFit: 'cover', borderRadius: 4, flexShrink: 0, background: '#e2e8f0' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          ) : (
            <div style={{ width: 56, height: 40, borderRadius: 4, background: '#e2e8f0', flexShrink: 0 }} />
          )}
          <div>
            <Link
              to="/articles/$articleId/edit"
              params={{ articleId: String(row.post_id) }}
              style={{ textDecoration: 'none', color: 'var(--sidebar-text-active)', fontWeight: 500 }}
            >
              {row.title}
            </Link>
            {row.category_name && (
              <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginTop: 2 }}>
                {row.category_name}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: 100,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'author',
      header: 'Penulis',
      width: 120,
      render: (row) => (
        <span style={{ color: 'var(--sidebar-text)', fontSize: 12 }}>{row.author_name}</span>
      ),
    },
    {
      key: 'date',
      header: 'Tanggal',
      width: 100,
      render: (row) => (
        <span style={{ color: 'var(--sidebar-text)', fontSize: 12, whiteSpace: 'nowrap' }}>
          {formatDate(row.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      width: 80,
      render: (row) => {
        const transitions = getTransitions(row.status, role)
        return (
          <DropdownMenu>
            <DropdownMenuTrigger style={{ fontSize: 18, padding: '0 8px', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 4 }}>
              ⋮
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Link
                  to="/articles/$articleId/edit"
                  params={{ articleId: String(row.post_id) }}
                  style={{ textDecoration: 'none', color: 'inherit', display: 'block', width: '100%' }}
                >
                  Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setCloningId(row.post_id)
                  cloneMutation.mutate(row.post_id)
                }}
                disabled={cloningId === row.post_id}
              >
                {cloningId === row.post_id ? 'Menyalin...' : 'Duplikat'}
              </DropdownMenuItem>

              {transitions.length > 0 && <DropdownMenuSeparator />}
              {transitions.map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => changeStatusMutation.mutate({ id: row.post_id, status })}
                >
                  {STATUS_LABELS[status] ?? status}
                </DropdownMenuItem>
              ))}

              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setDeleteTarget(row)}
                    style={{ color: '#dc2626' }}
                  >
                    Hapus
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Artikel"
        subtitle="Kelola semua artikel"
        action={
          <Link to="/articles/new">
            <Button style={{ background: '#e63946', border: 'none' }}>+ Artikel Baru</Button>
          </Link>
        }
      />

      {/* Filter bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 0,
          padding: '0 24px',
          borderBottom: '1px solid var(--sidebar-border)',
          background: 'var(--topbar-bg)',
        }}
      >
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatusFilter(tab.value); setPage(1) }}
            style={{
              padding: '10px 14px',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: 13,
              color: statusFilter === tab.value ? '#e63946' : 'var(--sidebar-text)',
              borderBottom: statusFilter === tab.value ? '2px solid #e63946' : '2px solid transparent',
              fontWeight: statusFilter === tab.value ? 600 : 400,
              whiteSpace: 'nowrap',
            }}
          >
            {tab.label}
          </button>
        ))}

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, padding: '6px 0' }}>
          <Input
            placeholder="Cari artikel..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            style={{ width: 200, height: 32 }}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleSearch}
            style={{ height: 32 }}
          >
            Cari
          </Button>
        </div>
      </div>

      {/* Table */}
      <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <DataTable
            columns={columns}
            data={data?.data ?? []}
            loading={isLoading}
            keyExtractor={(row) => row.post_id}
            emptyText="Tidak ada artikel"
          />
          <Pagination
            page={page}
            total={data?.total ?? 0}
            perPage={20}
            onChange={(p) => setPage(p)}
          />
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Artikel"
        description={`Hapus artikel "${deleteTarget?.title}"? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.post_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
