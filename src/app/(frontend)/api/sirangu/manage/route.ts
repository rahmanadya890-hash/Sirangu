import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { failure, invalid } from '@/lib/sirangu-data'
import { stockBalance } from '@/collections/Sirangu'

export async function GET() {
  try {
    const user = await appAuth.current()
    if (!user || user.role !== 'admin') return invalid('Halaman khusus Admin.', 403)
    const payload = await getPayloadClient()
    const scope = { user, overrideAccess: false, depth: 0, pagination: false, sort: 'name' } as const
    const [users, menus, materials, equipment, movements] = await Promise.all([
      payload.find({ ...scope, collection: 'users', select: { name: true, username: true, role: true, address: true, phone: true, active: true } }),
      payload.find({ ...scope, collection: 'menus' }),
      payload.find({ ...scope, collection: 'materials' }),
      payload.find({ ...scope, collection: 'equipment' }),
      payload.find({ ...scope, sort: ['createdAt', 'id'], collection: 'stock-movements' }),
    ])
    return Response.json({ self: user.id, users: users.docs, menus: menus.docs, materials: materials.docs.map((item) => ({ ...item, stock: stockBalance(movements.docs.filter((row) => row.material === item.id)) })), equipment: equipment.docs })
  } catch (err) { return failure(err) }
}

export async function POST(request: Request) {
  try {
    const user = await appAuth.current()
    if (!user || user.role !== 'admin') return invalid('Halaman khusus Admin.', 403)
    const { kind, id, fields } = await request.json()
    if (!fields || typeof fields !== 'object' || (id != null && (typeof id !== 'string' || !id || id.length > 100))) return invalid('Data tidak valid.')
    const payload = await getPayloadClient()
    const scope = { user, overrideAccess: false, depth: 0 } as const
    const text = (key: string, max = 160) => typeof fields[key] === 'string' ? fields[key].trim().slice(0, max) : ''
    const number = (key: string, min: number, max: number, whole = true) => {
      const value = fields[key]
      return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max && (!whole || Number.isInteger(value)) ? value : null
    }
    const active = fields.active === true
    const name = text('name')
    if (kind !== 'hpp' && !name) return invalid('Nama wajib diisi.')
    if (kind === 'users') {
      const username = text('username', 100).toLowerCase()
      const role = fields.role === 'admin' || fields.role === 'pemilik' || fields.role === 'pegawai' ? fields.role : null
      const password = typeof fields.password === 'string' ? fields.password : ''
      if (!role || !/^[a-z0-9._-]{3,100}$/.test(username) || (!id && !password) || (password && (password.length < 12 || password.length > 256))) return invalid('Periksa peran, username, dan password (minimal 12 karakter).')
      const data = { name, username, role, active, phone: text('phone', 40), address: text('address'), ...(password ? { password } : {}) }
      if (id) await payload.update({ ...scope, collection: 'users', id, data })
      else await payload.create({ ...scope, collection: 'users', data })
    } else if (kind === 'menus') {
      const price = number('price', 1, 9999999)
      const category = fields.category === 'Makanan' || fields.category === 'Minuman' ? fields.category : null
      if (price === null || !category) return invalid('Periksa harga dan kategori menu.')
      const data = { name, price, category, description: text('description', 500), available: fields.available === true, active }
      if (id) await payload.update({ ...scope, collection: 'menus', id, data })
      else await payload.create({ ...scope, collection: 'menus', data, draft: true })
    } else if (kind === 'materials') {
      const minimum = number('minimum', 0, 999999, false)
      const unit = text('unit')
      if (minimum === null || !unit) return invalid('Periksa satuan dan stok minimum.')
      const data = { name, unit, minimum, active }
      if (id) await payload.update({ ...scope, collection: 'materials', id, data })
      else await payload.create({ ...scope, collection: 'materials', data })
    } else if (kind === 'equipment') {
      const quantity = text('quantity')
      const condition = text('condition')
      if (!quantity || !condition) return invalid('Jumlah dan kondisi wajib diisi.')
      const data = { name, quantity, condition }
      if (id) await payload.update({ ...scope, collection: 'equipment', id, data })
      else await payload.create({ ...scope, collection: 'equipment', data })
    } else if (kind === 'hpp' && id) {
      const cost = number('cost', 0, 9999999)
      if (cost === null) return invalid('Masukkan HPP per porsi yang valid.')
      await payload.update({ ...scope, collection: 'menus', id, data: { cost, costNote: text('costNote') } })
    } else return invalid('Bagian tidak dikenali.')
    return Response.json({ ok: true })
  } catch (err) { return failure(err) }
}
