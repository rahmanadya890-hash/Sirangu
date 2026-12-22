import { appAuth } from '@/lib/app-auth'
import StaffLogin from '@/lib/StaffLogin'
import { OwnerApp } from '../staff/OwnerApp'

export default async function OwnerPage() {
  const user = await appAuth.current()
  return user?.role === 'pemilik' ? <OwnerApp name={user.name} /> : <StaffLogin role="pemilik" />
}
