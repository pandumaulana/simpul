import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_auth/articles/new')({
  component: () => <div>New Article (Task 14)</div>,
})
