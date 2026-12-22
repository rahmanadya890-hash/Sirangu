
import { createHash } from 'node:crypto'
import { APIError } from 'payload'
import type { Access, CollectionConfig, Field } from 'payload'
import { revalidateTag } from 'next/cache'

export type StaffRole = 'pegawai' | 'admin' | 'pemilik'

type Identity = {
  collection?: string
  role?: string
  active?: boolean
}

const isCms = (user: Identity | null | undefined) =>
  user?.collection === 'admins'

const hasRole = (user: Identity | null | undefined, roles: StaffRole[]) =>
  user?.collection === 'users' &&
  user.active === true &&
  roles.includes(user.role as StaffRole)

const manager: Access = ({ req }) =>
  isCms(req.user) || hasRole(req.user, ['admin'])

const staff: Access = ({ req }) =>
  isCms(req.user) || hasRole(req.user, ['admin', 'pegawai', 'pemilik'])

const operate: Access = ({ req }) =>
  isCms(req.user) || hasRole(req.user, ['pegawai'])

const deny = () => false

const whole = (value: number | null | undefined) =>
  Number.isSafeInteger(value) || 'Masukkan bilangan bulat.'

const text = (
  name: string,
  label: string,
  required = true,
): Field => ({
  name,
  label,
  type: 'text',
  required,
  maxLength: 160,
})

const stockNumber = (name: string, label: string): Field => ({
  name,
  label,
  type: 'number',
  required: true,
  min: 0,
  max: 999999,
})

const standard = {
  admin: { useAsTitle: 'name' },
  access: {
    read: staff,
    create: manager,
    update: manager,
    delete: manager,
  },
}

export function refreshMenu() {
  try {
    revalidateTag('sirangu-menu', { expire: 0 })
  } catch {
    // CLI writes do not provide a Next.js request cache context.
  }
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Akun Sirangu',
    plural: 'Akun Sirangu',
  },
  auth: {
    loginWithUsername: {
      allowEmailLogin: false,
      requireEmail: false,
      requireUsername: true,
    },
    useSessions: true,
    tokenExpiration: 8 * 3600,
    maxLoginAttempts: 5,
  },
  admin: { useAsTitle: 'name' },
  access: {
    admin: deny,
    create: manager,
    update: manager,
    delete: deny,
    read: ({ req }) =>
      isCms(req.user) ||
      hasRole(req.user, ['admin']) ||
      (req.user?.collection === 'users' && {
        id: { equals: req.user.id },
      }),
  },
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (!user.active) {
          throw new APIError('Akun tidak aktif.', 403)
        }
        return user
      },
    ],
    beforeChange: [
      ({ req, originalDoc, data }) => {
        if (
          req.user?.collection === 'users' &&
          req.user.id === originalDoc?.id &&
          (
            data.active === false ||
            (data.role && data.role !== 'admin')
          )
        ) {
          throw new APIError(
            'Akun sendiri tidak dapat dinonaktifkan atau diubah perannya.',
            400,
          )
        }
        return data
      },
    ],
  },
  fields: [
    text('name', 'Nama'),
    text('address', 'Alamat', false),
    text('phone', 'No. telepon', false),
    {
      name: 'role',
      type: 'select',
      label: 'Peran',
      options: ['pegawai', 'admin', 'pemilik'],
      required: true,
      defaultValue: 'pegawai',
    },
    {
      name: 'active',
      type: 'checkbox',
      label: 'Aktif',
      defaultValue: true,
      required: true,
    },
  ],
}

export const Menus: CollectionConfig = {
  ...standard,
  slug: 'menus',
  hooks: {
    afterChange: [refreshMenu],
    afterDelete: [refreshMenu],
  },
  access: {
    ...standard.access,
    read: ({ req }) =>
      isCms(req.user) ||
      hasRole(req.user, ['admin', 'pegawai', 'pemilik']) ||
      { active: { equals: true } },
    delete: deny,
  },
  fields: [
    text('name', 'Nama menu'),
    {
      name: 'slug',
      type: 'slug',
      useAsSlug: 'name',
    },
    {
      name: 'category',
      type: 'select',
      options: ['Makanan', 'Minuman'],
      required: true,
      defaultValue: 'Makanan',
    },
    {
      name: 'price',
      type: 'number',
      label: 'Harga (Rp)',
      required: true,
      min: 1,
      max: 9999999,
      validate: whole,
    },
    {
      name: 'description',
      type: 'textarea',
      maxLength: 500,
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'available',
      type: 'checkbox',
      defaultValue: true,
      required: true,
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      required: true,
    },
    {
      name: 'cost',
      label: 'HPP per porsi',
      type: 'number',
      min: 0,
      max: 9999999,
      validate: (value: number | null | undefined) =>
        value == null || whole(value),
      access: {
        read: ({ req }) =>
          req.context.siranguCheckout === true ||
          isCms(req.user) ||
          hasRole(req.user, ['admin', 'pemilik']),
      },
    },
    {
      name: 'costNote',
      label: 'Catatan HPP',
      type: 'text',
      maxLength: 160,
      access: {
        read: ({ req }) =>
          isCms(req.user) ||
          hasRole(req.user, ['admin', 'pemilik']),
      },
    },
  ],
}

export const Materials: CollectionConfig = {
  ...standard,
  slug: 'materials',
  access: {
    ...standard.access,
    delete: deny,
  },
  fields: [
    text('name', 'Nama bahan'),
    text('unit', 'Satuan'),
    stockNumber('minimum', 'Stok minimum'),
    {
      name: 'active',
      type: 'checkbox',
      required: true,
      defaultValue: true,
    },
  ],
}

export const Equipment: CollectionConfig = {
  ...standard,
  slug: 'equipment',
  fields: [
    text('name', 'Nama alat'),
    text('quantity', 'Jumlah'),
    text('condition', 'Kondisi'),
  ],
}

export const StockMovements: CollectionConfig = {
  slug: 'stock-movements',
  access: {
    read: staff,
    create: operate,
    update: deny,
    delete: deny,
  },
  hooks: {
    beforeValidate: [
      async ({ req, data }) => {
        if (!data) return data

        if (data.mode !== 'adjust' && !(data.amount > 0)) {
          throw new APIError('Jumlah harus lebih dari nol.', 400)
        }

        if (data.mode === 'adjust' && !data.note?.trim()) {
          throw new APIError('Isi alasan perubahan.', 400)
        }

        const material = await req.payload.findByID({
          collection: 'materials',
          id: data.material,
          req,
          overrideAccess: false,
        })

        if (!material.active) {
          throw new APIError('Bahan tidak aktif.', 400)
        }

        if (data.mode === 'usage') {
          const ledger = await req.payload.find({
            collection: 'stock-movements',
            req,
            overrideAccess: false,
            depth: 0,
            pagination: false,
            sort: ['createdAt', 'id'],
            where: {
              material: { equals: data.material },
            },
          })

          if (stockBalance(ledger.docs) < data.amount) {
            throw new APIError(
              'Jumlah yang dipakai melebihi stok.',
              400,
            )
          }
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'material',
      type: 'relationship',
      relationTo: 'materials',
      required: true,
      index: true,
    },
    {
      name: 'mode',
      type: 'select',
      options: ['incoming', 'usage', 'adjust'],
      required: true,
    },
    stockNumber('amount', 'Jumlah'),
    {
      name: 'date',
      type: 'date',
      required: true,
    },
    text('note', 'Catatan', false),
  ],
}

export function stockBalance(
  entries: { mode: string; amount: number }[],
) {
  return Math.round(
    entries.reduce(
      (sum, row) =>
        row.mode === 'adjust'
          ? row.amount
          : sum +
            (row.mode === 'incoming'
              ? row.amount
              : -row.amount),
      0,
    ) * 100,
  ) / 100
}

export const orderDigest = (token: string) =>
  createHash('sha256').update(token).digest('hex')

const contextOrder = ({ req }: Parameters<Access>[0]) =>
  typeof req.context.siranguTracking === 'string'
    ? {
        trackingHash: {
          equals: req.context.siranguTracking,
        },
      }
    : false

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: { useAsTitle: 'number' },
  access: {
    read: (args) =>
      isCms(args.req.user) ||
      hasRole(args.req.user, ['pegawai', 'admin', 'pemilik']) ||
      contextOrder(args),

    create: ({ req }) =>
      req.context.siranguCheckout === true,

    update: (args) =>
      args.req.context.siranguAdvance === true
        ? hasRole(args.req.user, ['pegawai'])
        : args.req.context.siranguGuestUpdate === true &&
          contextOrder(args),

    delete: deny,
  },
  hooks: {
    beforeValidate: [
      async ({ req, operation, data, originalDoc }) => {
        if (!data) return data

        if (operation === 'create') {
          const token = req.context.siranguTracking

          if (
            !req.context.siranguCheckout ||
            typeof token !== 'string'
          ) {
            throw new APIError('Pesanan tidak sah.', 403)
          }

          const items = Array.isArray(data.items)
            ? data.items
            : []

          if (items.length < 1 || items.length > 30) {
            throw new APIError('Keranjang tidak valid.', 400)
          }

          const lines = await Promise.all(
            items.map(async (line) => {
              const {
                menu,
                quantity,
                customPrice,
                note,
              } = line

              if (
                !Number.isSafeInteger(quantity) ||
                quantity < 1 ||
                quantity > 99
              ) {
                throw new APIError(
                  'Jumlah pesanan tidak valid.',
                  400,
                )
              }

              const product = await req.payload.findByID({
                collection: 'menus',
                id: menu,
                req,
                overrideAccess: false,
                depth: 0,
              })

              if (!product.active || !product.available) {
                throw new APIError(
                  `${product.name} tidak tersedia.`,
                  400,
                )
              }

              if (
                customPrice != null &&
                (
                  product.category !== 'Makanan' ||
                  ![10000, 15000, 20000].includes(customPrice)
                )
              ) {
                throw new APIError(
                  'Nominal request tidak valid.',
                  400,
                )
              }

              return {
                menu: product.id,
                name: product.name,
                quantity,
                price: customPrice ?? product.price,
                cost: product.cost ?? null,
                customPrice,
                note,
              }
            }),
          )
// Ambil tanggal hari ini berdasarkan waktu Indonesia.
const now = new Date()
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
}).format(now)

const tomorrowDate = new Date(`${today}T00:00:00+07:00`)
tomorrowDate.setDate(tomorrowDate.getDate() + 1)

const tomorrow = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
}).format(tomorrowDate)

// Ambil pesanan yang dibuat hari ini saja.
const existingOrders = await req.payload.find({
  collection: 'orders',
  req,
  overrideAccess: true,
  depth: 0,
  pagination: false,
  where: {
    and: [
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
})

const maxNumber = existingOrders.docs.reduce(
  (max, order) => {
    const current = Number(order.number)

    return Number.isSafeInteger(current) && current > max
      ? current
      : max
  },
  0,
)

const nextNumber = String(maxNumber + 1).padStart(3, '0')

          return {
            items: lines,
            number: nextNumber,
            trackingHash: token,
            stage: 'verify',
            method: 'cash',
            total: lines.reduce(
              (sum, line) =>
                sum + line.quantity * line.price,
              0,
            ),
          }
        }

        if (req.context.siranguAdvance) {
          if (
            (
              originalDoc?.stage === 'verify' &&
              data.stage !== 'processing'
            ) ||
            (
              originalDoc?.stage === 'processing' &&
              data.stage !== 'finished'
            ) ||
            originalDoc?.stage === 'finished'
          ) {
            throw new APIError(
              'Status pesanan sudah berubah.',
              409,
            )
          }

          return {
            ...originalDoc,
            ...data,
            stage: data.stage,
          }
        }

         if (req.context.siranguGuestUpdate) {
          if (
            data.method &&
            originalDoc?.stage === 'verify'
          ) {
            return {
              ...data,
              number: originalDoc.number,
              trackingHash: originalDoc.trackingHash,
              stage: originalDoc.stage,
              method: data.method,
              total: originalDoc.total,
              items: originalDoc.items,
            }
          }

          if (
            data.review &&
            originalDoc?.stage === 'finished' &&
            !originalDoc?.review?.submittedAt
          ) {
            return {
              ...data,
              number: originalDoc.number,
              trackingHash: originalDoc.trackingHash,
              stage: originalDoc.stage,
              method: originalDoc.method,
              total: originalDoc.total,
              items: originalDoc.items,
              review: {
                ...originalDoc.review,
                ...data.review,
                submittedAt: new Date().toISOString(),
              },
            }
          }

          throw new APIError(
            'Pesanan tidak dapat diperbarui.',
            409,
          )
        }

        throw new APIError(
          'Perubahan tidak diizinkan.',
          403,
        )
      },
    ],
  },
  fields: [
    {
      name: 'number',
      type: 'text',
      required: true,
      unique: false,
      access: {
        create: ({ req }) =>
          req.context.siranguCheckout === true,
        update: deny,
      },
    },
    {
      name: 'trackingHash',
      type: 'text',
      required: true,
      unique: true,
      hidden: true,
     access: {
      create: ({ req }) =>
      req.context.siranguCheckout === true,
      update: deny,
      read: () => true,
    },
    },
    {
      name: 'stage',
      type: 'select',
      options: ['verify', 'processing', 'finished'],
      required: true,
      index: true,
      access: {
        create: ({ req }) =>
          req.context.siranguCheckout === true,
        update: ({ req }) =>
          req.context.siranguAdvance === true,
      },
    },
    {
      name: 'method',
      type: 'select',
      options: ['cash', 'noncash'],
      required: true,
    },
    {
      name: 'total',
      type: 'number',
      required: true,
      min: 0,
      access: {
        create: ({ req }) =>
          req.context.siranguCheckout === true,
        update: deny,
      },
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 30,
      access: {
        create: ({ req }) =>
          req.context.siranguCheckout === true,
        update: deny,
      },
      fields: [
        {
          name: 'menu',
          type: 'relationship',
          relationTo: 'menus',
          required: true,
        },
        text('name', 'Nama menu'),
        {
          name: 'quantity',
          type: 'number',
          required: true,
          min: 1,
          max: 99,
          validate: whole,
        },
        {
          name: 'price',
          type: 'number',
          required: true,
          min: 1,
        },
        {
          name: 'cost',
          type: 'number',
          min: 0,
          access: {
            read: ({ req }) =>
              isCms(req.user) ||
              hasRole(req.user, ['admin', 'pemilik']),
          },
        },
        {
          name: 'customPrice',
          type: 'number',
        },
        text('note', 'Catatan', false),
      ],
    },
    {
      name: 'review',
      type: 'group',
      fields: [
        {
          name: 'rating',
          type: 'number',
          min: 1,
          max: 5,
          validate: (
            value: number | null | undefined,
          ) => value == null || whole(value),
        },
        {
          name: 'tags',
          type: 'select',
          hasMany: true,
          options: [
            'Rasa enak',
            'Pedas mantap',
            'Porsi pas',
            'Pelayanan ramah',
            'Kemasan rapi',
            'Cepat & hangat',
          ],
        },
        {
          name: 'text',
          type: 'textarea',
          maxLength: 600,
        },
        {
          name: 'submittedAt',
          type: 'date',
        },
      ],
    },
  ],
}
