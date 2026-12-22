import EmployeeApp from '@/pegawai/EmployeeApp'
import StaffLogin from '@/lib/StaffLogin'
import { appAuth } from '@/lib/app-auth'

export default async function EmployeePage() {
  const user = await appAuth.current()
  return user?.role === 'pegawai' ? <EmployeeApp name={user.name} /> : <StaffLogin role="pegawai" />
}
