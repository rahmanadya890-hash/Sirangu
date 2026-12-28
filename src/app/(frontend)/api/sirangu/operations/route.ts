
import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'
import { failure, invalid, orderView } from '@/lib/sirangu-data'
import { stockBalance } from '@/collections/Sirangu'

function validId(id: unknown): id is string | number {
  if (typeof id === 'string') {
    return id.trim().length > 0 && id.length <= 100
  }

  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0
}

export async function GET() {
  try {
    const user = await appAuth.current()

    if (!user || user.role !== 'pegawai') {
      return invalid('Masuk kembali sebagai Pegawai.', 401)
    }

    const payload = await getPayloadClient()
    const policy = { user, overrideAccess: false, depth: 0 } as const

    const now = new Date()

    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
    }).format(now)

    const tomorrowDate = new Date(`${today}T00:00:00+07:00`)
    tomorrowDate.setDate(tomorrowDate.getDate() + 1)

    const tomorrow = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
    }).format(tomorrowDate)

    const [orders, materials, ledger] = await Promise.all([
      payload.find({
        ...policy,
        collection: 'orders',
        pagination: false,
        sort: '-createdAt',
        where: {
          or: [
            {
              stage: {
                in: ['verify', 'processing'],
              },
            },
            {
              and: [
                {
                  stage: {
                    equals: 'finished',
                  },
                },
                {
                  createdAt: {
                    greater_than_equal: `${today}T00:00:00.000+07:00`,
                  },
                },
                {
                  createdAt: {
                    less_than: `${tomorrow}T00:00:00.000+07:00`,
                  },
                },
              ],
            },
          ],
        },
      }),

      payload.find({
        ...policy,
        collection: 'materials',
        pagination: false,
        sort: 'name',
        where: {
          active: {
            equals: true,
          },
        },
      }),

      payload.find({
        ...policy,
        collection: 'stock-movements',
        pagination: false,
        sort: ['createdAt', 'id'],
      }),
    ])

    const stock = materials.docs.map((material) => ({
      ...material,
      amount: stockBalance(
        ledger.docs.filter((row) => row.material === material.id),
      ),
    }))

    const log = ledger.docs.slice(-100).reverse().map((entry) => {
      const material = stock.find((row) => row.id === entry.material)

      return {
        id: entry.id,
        name: material?.name ?? 'Bahan diarsipkan',
        mode: entry.mode,
        amount: entry.amount,
        unit: material?.unit ?? '',
        date: entry.date.slice(0, 10),
        note: entry.note || '',
      }
    })

    return Response.json({
      orders: orders.docs.map(orderView),
      stock,
      log,
    })
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request) {
  try {
    const user = await appAuth.current()

    if (!user || user.role !== 'pegawai') {
      return invalid('Masuk kembali sebagai Pegawai.', 401)
    }

    const payload = await getPayloadClient()

    const {
      action,
      id,
      mode,
      amount,
      date,
      note,
      stage,
    } = await request.json()

    if (!validId(id)) {
      return invalid('ID data tidak valid.')
    }

    const recordId = String(id)

    if (action === 'advance') {
      if (stage !== 'processing' && stage !== 'finished') {
        return invalid('Status pesanan tidak valid.')
      }

      await payload.update({
        collection: 'orders',
        id: recordId,
        user,
        overrideAccess: false,
        context: {
          siranguAdvance: true,
        },
        data: {
          stage,
        },
      })

      return Response.json({
        ok: true,
      })
    }

    if (
      action !== 'stock' ||
      (mode !== 'incoming' &&
        mode !== 'usage' &&
        mode !== 'adjust') ||
      typeof amount !== 'number' ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount > 999999 ||
      typeof date !== 'string' ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      Number.isNaN(Date.parse(date))
    ) {
      return invalid('Periksa jumlah dan tanggal.')
    }

    await payload.create({
      collection: 'stock-movements',
      user,
      overrideAccess: false,
      data: {
        material: Number(recordId),
        mode,
        amount,
        date: new Date(date).toISOString(),
        note: typeof note === 'string'
          ? note.trim().slice(0, 160)
          : '',
      },
    })

    return Response.json({
      ok: true,
    })
  } catch (error) {
    return failure(error)
  }
}
