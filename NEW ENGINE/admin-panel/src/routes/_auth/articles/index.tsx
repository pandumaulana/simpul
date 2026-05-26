import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_auth/articles/')({
  component: () => <div>Articles List (Task 13)</div>,
})
