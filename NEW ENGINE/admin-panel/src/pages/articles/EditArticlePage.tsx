import { useParams } from '@tanstack/react-router'
import { ArticleEditorPage } from './ArticleEditorPage'

export function EditArticlePage() {
  const { articleId } = useParams({ strict: false }) as { articleId: string }
  return <ArticleEditorPage articleId={articleId} />
}
