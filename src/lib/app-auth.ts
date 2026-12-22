import { cookies } from 'next/headers'
import { createPayloadRequest, logoutOperation } from 'payload'
import { getPayloadClient } from './payload'

export function createAppAuth(collection: 'users') {
  const cookieName = 'app-session'
  const isolatedHeaders = (token: string) => new Headers({ Authorization: `JWT ${token}` })
  return {
    async current() {
      const token = (await cookies()).get(cookieName)?.value
      if (!token) return null
      const payload = await getPayloadClient()
      const { user } = await payload.auth({ headers: isolatedHeaders(token) })
      return user?.collection === collection && user.active ? user : null
    },
    async login(username: string, password: string, role: string) {
      const payload = await getPayloadClient()
      const result = await payload.login({ collection, data: { username, password }, overrideAccess: false })
      if (!result.token || !result.user?.active || result.user.role !== role) return false
      const jar = await cookies()
      jar.set(cookieName, result.token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 8 * 3600 })
      return true
    },
    async logout() {
      const jar = await cookies()
      const token = jar.get(cookieName)?.value
      if (token) {
        const payload = await getPayloadClient()
        const headers = isolatedHeaders(token)
        const { user } = await payload.auth({ headers })
        if (user?.collection === collection) {
          const req = await createPayloadRequest({ req: { headers }, user, payload })
          await logoutOperation({ req, collection: payload.collections[collection] })
        }
      }
      jar.delete(cookieName)
    },
  }
}

export const appAuth = createAppAuth('users')
