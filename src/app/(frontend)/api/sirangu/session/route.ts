import { appAuth } from '@/lib/app-auth'

export async function POST(request: Request) {
  try {
    const { username, password, role } = await request.json()
    if (typeof username !== 'string' || !username.trim() || username.length > 100 || typeof password !== 'string' || !password || password.length > 256 || !['pegawai', 'admin', 'pemilik'].includes(role)) {
      return Response.json({ error: 'Isi username dan password yang valid.' }, { status: 400 })
    }
    if (await appAuth.login(username.trim().toLowerCase(), password, role)) return Response.json({ ok: true })
  } catch {
    // Do not disclose whether a username exists.
  }
  return Response.json({ error: 'Username atau Password salah. Silahkan coba lagi!' }, { status: 401 })
}

export async function DELETE() {
  try {
    await appAuth.logout()
    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: 'Belum bisa keluar. Silakan coba lagi.' }, { status: 503 })
  }
}
