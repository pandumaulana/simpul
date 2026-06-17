import client from './client'

export const listInvitations     = ()            => client.get('/invitations')
export const createInvitation    = (data)        => client.post('/invitations', data)
export const getInvitation       = (id)          => client.get(`/invitations/${id}`)
export const updateInvitation    = (id, data)    => client.put(`/invitations/${id}`, data)
export const deleteInvitation    = (id)          => client.delete(`/invitations/${id}`)
export const getPublicInvitation = (slug)        => client.get(`/i/${slug}`)
export const listGuests          = (invId)       => client.get(`/invitations/${invId}/guests`)
export const submitRsvp          = (slug, data)  => client.post(`/i/${slug}/rsvp`, data)
export const uploadMedia         = (file)        => {
  const form = new FormData()
  form.append('file', file)
  return client.post('/media', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
