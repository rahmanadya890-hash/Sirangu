import { appAuth } from '@/lib/app-auth'
import StaffLogin from '@/lib/StaffLogin'
import { AdminApp } from '../staff/AdminApp'

export default async function AdminPage() {
  const user = await appAuth.current()
  return user?.role === 'admin' ? <AdminApp name={user.name} /> : <StaffLogin role="admin" />
}
