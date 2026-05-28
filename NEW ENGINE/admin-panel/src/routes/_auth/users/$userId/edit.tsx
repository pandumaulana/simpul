import { createFileRoute } from '@tanstack/react-router'
import { UserFormPage } from '@/pages/users/UserFormPage'

export const Route = createFileRoute('/_auth/users/$userId/edit')({
  component: function EditUserPage() {
    const { userId } = Route.useParams()
    return <UserFormPage userId={Number(userId)} />
  },
})
