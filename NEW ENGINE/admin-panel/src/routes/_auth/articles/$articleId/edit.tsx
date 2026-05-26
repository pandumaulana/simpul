import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_auth/articles/$articleId/edit')({
  component: () => {
    const { articleId } = Route.useParams()
    return <div>Edit Article {articleId} (Task 14)</div>
  },
})
