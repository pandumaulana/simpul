import { api } from '../axios'

export type AiAction = 'tags' | 'keywords' | 'summarize' | 'meta_title' | 'meta_desc'

interface AiRequest {
  action: AiAction
  title: string
  content?: string
}

interface AiResponse {
  result: string[] | string
}

export const aiApi = {
  generate: (req: AiRequest) =>
    api.post<AiResponse>('/admin/ai/assist', req).then((r) => r.data.result),
}
