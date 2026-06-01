import { api } from '../axios'

export interface BunnyUploadCredentials {
  guid: string
  library_id: number
  embed_url: string
  tus_endpoint: string
  authorization_signature: string
  authorization_expire: number
}

export const bunnyVideoApi = {
  createVideo: (title: string): Promise<BunnyUploadCredentials> =>
    api.post('/admin/bunny/video/create', { title }).then((r) => r.data),

  deleteVideo: (guid: string): Promise<void> =>
    api.delete(`/admin/bunny/video/${guid}`).then(() => undefined),
}
