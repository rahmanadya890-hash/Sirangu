
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { failure, invalid } from '@/lib/sirangu-data'
import { stockBalance } from '@/collections/Sirangu'

export async function GET() {
  try {
    const user = await appAuth.current()
    if (!user || user.role !== 'pemilik') return invalid('Halaman khusus Pemilik.', 403)

    const payload = await getPayloadClient()
    const scope = { user, overrideAccess: false, depth: 0, pagination: false } as const

    const [orders, materials, movements, equipment] = await Promise.all([
      payload.find({
        ...scope,
        collection: 'orders',
        where: { stage: { equals: 'finished' } },
        sort: '-createdAt',
      }),
      payload.find({
        ...scope,
        collection: 'materials',
        sort: 'name',
        where: { active: { equals: true } },
      }),
      payload.find({
        ...scope,
        collection: 'stock-movements',
        sort: ['createdAt', 'id'],
      }),
      payload.find({
        ...scope,
        collection: 'equipment',
        sort: 'name',
      }),
    ])

    return Response.json({
      sales: orders.docs.map((order) => ({
        id: order.id,
        number: order.number,
        time: order.createdAt,
        total: order.total,
        method: order.method,
        cost: order.items.some((item) => item.cost == null)
          ? null
          : order.items.reduce(
              (sum, item) => sum + Number(item.cost) * item.quantity,
              0,
            ),
      })),

      reviews: orders.docs
        .filter((order) => Boolean(order.review?.submittedAt))
        .map((order) => ({
          id: order.id,
          number: order.number,
          time: order.review?.submittedAt || order.createdAt,
          rating: Number(order.review?.rating || 0),
          tags: order.review?.tags || [],
          text: order.review?.text || '',
        })),

      materials: materials.docs.map((item) => ({
        id: item.id,
        name: item.name,
        unit: item.unit,
        minimum: item.minimum,
        stock: stockBalance(
          movements.docs.filter((row) => row.material === item.id),
        ),
      })),

      equipment: equipment.docs.map(({ id, name, quantity, condition }) => ({
        id,
        name,
        quantity,
        condition,
      })),
    })
  } catch (err) {
    return failure(err)
  }
}
