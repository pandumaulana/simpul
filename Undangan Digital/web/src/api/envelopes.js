import client from './client'

export const listEnvelopes  = (invId)       => client.get(`/invitations/${invId}/envelopes`)
export const createEnvelope = (invId, data) => client.post(`/invitations/${invId}/envelopes`, data)
export const deleteEnvelope = (id)          => client.delete(`/envelopes/${id}`)
export const uploadQris     = (file)        => {
  const form = new FormData()
  form.append('file', file)
  return client.post('/media', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
