
import type { Menu, Order } from '@/payload-types'
import type { MenuCard, OrderView } from './sirangu-client'

export function menuCard(doc: Menu): MenuCard {
  const heights: Record<string, number> = {
    'mix-chili-oil': 639,
    'mix-cabe-ijo': 642,
    'tulang-chili-oil': 664,
    'tulang-cabe-ijo': 677,
    'ceker-chili-oil': 658,
    'es-teh-sirangu': 683,
  }

  return {
    id: String(doc.id),
    name: doc.name,
    price: doc.price,
    description: doc.description || '',
    image: typeof doc.photo === 'object' && doc.photo?.url ? doc.photo.url : '',
    drink: doc.category === 'Minuman',
    available: doc.available,
    height: heights[doc.slug ?? ''] ?? 640,
    offset: doc.slug === 'tulang-cabe-ijo',
  }
}

export function orderView(doc: Order): OrderView {
  return {
    id: String(doc.id),
    number: doc.number,
    time: doc.createdAt,
    stage: doc.stage,
    method: doc.method,
    lines: doc.items.map((line) => ({
      menuId: String(typeof line.menu === 'object' ? line.menu.id : line.menu),
      name: line.name,
      price: line.price,
      quantity: line.quantity,
      note: line.note || undefined,
      customPrice: line.customPrice ?? undefined,
    })),
    reviewed: Boolean(doc.review?.submittedAt),
  }
}

export function failure(error: unknown) {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number(error.status)
      : 500

  return Response.json(
    {
      error:
        status >= 400 && status < 500 && error instanceof Error
          ? error.message
          : 'Belum bisa terhubung. Silakan coba lagi.',
    },
    { status: status >= 400 && status < 500 ? status : 503 }
  )
}

export function invalid(error: string, status = 400) {
  return Response.json({ error }, { status })
}
