import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { orderDigest } from '@/collections/Sirangu'
import { getPayloadClient } from '@/lib/payload'
import { failure, invalid, orderView } from '@/lib/sirangu-data'

const cookieName = 'sirangu-order'

const tags = [
  'Rasa enak',
  'Pedas mantap',
  'Porsi pas',
  'Pelayanan ramah',
  'Kemasan rapi',
  'Cepat & hangat',
] as const

const validToken = (token: string | undefined): token is string =>
  !!token && /^[\da-f]{64}$/.test(token)

async function activeOrder() {
  const token = (await cookies()).get(cookieName)?.value

  if (!validToken(token)) return null

  const payload = await getPayloadClient()
  const context = { siranguTracking: orderDigest(token) }

  const { docs } = await payload.find({
    collection: 'orders',
    overrideAccess: true,
    context,
    where: {
      trackingHash: {
        equals: context.siranguTracking,
      },
    },
    limit: 1,
    depth: 0,
  })

  return docs[0] ? { payload, context, order: docs[0] } : null
}

export async function GET() {
  try {
    const active = await activeOrder()

    return Response.json({
      order: active ? orderView(active.order) : null,
    })
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request) {
  try {
    const prior = await activeOrder()

    if (prior) {
      return invalid(
        'Masih ada pesanan di perangkat ini. Selesaikan dulu sebelum memesan lagi.',
        409,
      )
    }

    const { lines } = await request.json()

    if (!Array.isArray(lines) || !lines.length || lines.length > 30) {
      return invalid('Keranjang tidak valid.')
    }

    const payload = await getPayloadClient()

    const items: {
      menu: number
      quantity: number
      customPrice?: number
      note?: string
      name: string
      price: number
    }[] = []

    for (const line of lines) {
      if (
        !line ||
        typeof line.menuId !== 'string' ||
        !/^[a-zA-Z0-9_-]+$/.test(line.menuId) ||
        typeof line.quantity !== 'number' ||
        !Number.isSafeInteger(line.quantity) ||
        line.quantity < 1 ||
        line.quantity > 99
      ) {
        return invalid('Ada menu atau jumlah yang tidak valid.')
      }

      if (
        line.customPrice !== undefined &&
        (
          typeof line.customPrice !== 'number' ||
          ![10000, 15000, 20000].includes(line.customPrice)
        )
      ) {
        return invalid('Harga pesanan tidak valid.')
      }

      const result = await payload.find({
        collection: 'menus',
        overrideAccess: false,
        depth: 0,
        limit: 1,
        where: {
          slug: {
            equals: line.menuId,
          },
        },
      })

      const product = result.docs[0]

      if (!product || !product.active || !product.available) {
        return invalid(
          `Menu ${line.menuId} tidak ditemukan atau sedang tidak tersedia.`,
        )
      }

      items.push({
        menu: product.id,
        quantity: line.quantity,
        customPrice: line.customPrice,
        note:
          typeof line.note === 'string'
            ? line.note.trim().slice(0, 160)
            : undefined,
        name: '',
        price: 1,
      })
    }

    const token = randomBytes(32).toString('hex')
    const trackingHash = orderDigest(token)

    const order = await payload.create({
      collection: 'orders',
      overrideAccess: false,
      depth: 0,
      context: {
        siranguCheckout: true,
        siranguTracking: trackingHash,
      },
      data: {
        items,
        trackingHash,
        number: '',
        total: 0,
        stage: 'verify',
        method: 'cash',
      },
    })

    const jar = await cookies()

    jar.set(cookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 86400,
    })

    return Response.json(
      {
        order: orderView(order),
      },
      {
        status: 201,
      },
    )
  } catch (error) {
    return failure(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const active = await activeOrder()

    if (!active) {
      return invalid('Pesanan tidak ditemukan.', 404)
    }

    const { payload, context, order } = active

    const { method, rating, selectedTags, text } =
      await request.json()

    const selected = tags.filter(
      (tag) =>
        Array.isArray(selectedTags) &&
        selectedTags.includes(tag),
    )

    const reviewText =
      typeof text === 'string'
        ? text.trim().slice(0, 600)
        : ''

    const stars =
      Number.isSafeInteger(rating) &&
      rating >= 1 &&
      rating <= 5
        ? Number(rating)
        : undefined

    if (
      method !== 'cash' &&
      method !== 'noncash' &&
      !stars &&
      !selected.length &&
      !reviewText
    ) {
      return invalid('Tidak ada perubahan yang valid.')
    }

    const result = await payload.update({
      collection: 'orders',
      id: order.id,
      overrideAccess: false,
      depth: 0,
      context: {
        ...context,
        siranguGuestUpdate: true,
      },
      data:
        method === 'cash' || method === 'noncash'
          ? { method }
          : {
              review: {
                rating: stars,
                tags: selected,
                text: reviewText,
              },
            },
    })

    return Response.json({
      order: orderView(result),
    })
  } catch (error) {
    return failure(error)
  }
}

export async function DELETE() {
  try {
    const active = await activeOrder()

    if (active && active.order.stage !== 'finished') {
      return invalid('Pesanan belum selesai.', 409)
    }

    ;(await cookies()).delete(cookieName)

    return Response.json({
      ok: true,
    })
  } catch (error) {
    return failure(error)
  }
}
