import client from './client'

export const listPayments  = ()     => client.get('/payments')
export const submitPayment = (data) => {
  const form = new FormData()
  form.append('plan',           data.plan)
  form.append('bank_from',      data.bank_from)
  form.append('transfer_proof', data.transfer_proof)
  return client.post('/payments', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
