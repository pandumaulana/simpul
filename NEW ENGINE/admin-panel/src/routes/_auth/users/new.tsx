import { createFileRoute } from '@tanstack/react-router'
import { UserFormPage } from '@/pages/users/UserFormPage'

export const Route = createFileRoute('/_auth/users/new')({
  component: UserFormPage,
})
