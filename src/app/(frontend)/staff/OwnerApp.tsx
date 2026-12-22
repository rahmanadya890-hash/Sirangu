
'use client'

import { useEffect, useState } from 'react'
import { callSirangu } from '@/lib/sirangu-client'
import { Badge, field, numberFormat, Office, panel, rupiah, Table } from './Office'

const views = {
  finance: 'Laporan Keuangan',
  materials: 'Stok Bahan Baku',
  equipment: 'Peralatan',
  forecast: 'Perkiraan',
  reviews: 'Rating & Ulasan',
}

type View = keyof typeof views

type Report = {
  sales: {
    id: string
    number: string
    time: string
    total: number
    cost: number | null
    method: 'cash' | 'noncash'
  }[]
  reviews: {
    id: string
    number: string
    time: string
    rating: number
    tags: string[]
    text: string
  }[]
  materials: {
    id: string
    name: string
    unit: string
    minimum: number
    stock: number
  }[]
  equipment: {
    id: string
    name: string
    quantity: string
    condition: string
  }[]
}

const date = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  dateStyle: 'medium',
})

const dayKey = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const dayMs = 86_400_000
const total = (values: number[]) => values.reduce((a, b) => a + b, 0)
const stock = (value: number, unit: string) =>
  `${numberFormat.format(value)} ${unit}`

function Metrics({ values }: { values: [string, string | number][] }) {
  return (
    <div className="my-4 grid grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(155px,1fr))]">
      {values.map(([label, value]) => (
        <div key={label} className={`${panel} p-4`}>
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 text-lg font-bold sm:text-xl">{value}</p>
        </div>
      ))}
    </div>
  )
}

export function OwnerApp({ name }: { name: string }) {
  const [tab, setTab] = useState<View>('finance')
  const [data, setData] = useState<Report | null>(null)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState(30)
  const [reviewRating, setReviewRating] = useState('all')
  const [reviewPeriod, setReviewPeriod] = useState('all')


  async function load() {
    try {
      setData(await callSirangu<Report>('reports'))
      setError('')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    load()
    const timer = window.setInterval(load, 15000)
    return () => window.clearInterval(timer)
  }, [])

  const now = Date.now()
  const today = dayKey.format(now)
  const cutoff = dayKey.format(now - (period - 1) * dayMs)
  const forecastStart = dayKey.format(now - 6 * dayMs)

  const sales =
    data?.sales.filter((row) => {
      const day = dayKey.format(Date.parse(row.time))
      return day >= cutoff && day <= today
    }) ?? []

  const priorWeek =
    data?.sales.filter((row) => {
      const day = dayKey.format(Date.parse(row.time))
      return day >= forecastStart && day <= today
    }) ?? []

  const revenue = total(sales.map((row) => row.total))

  const hpp = sales.some((row) => row.cost === null)
    ? null
    : total(sales.map((row) => row.cost ?? 0))

  const average = total(priorWeek.map((row) => row.total)) / 7
  const forecast = Array.from(
    { length: 7 },
    (_, i) => date.format(now + (i + 1) * dayMs),
  )

  const materials = data?.materials ?? []
  const equipment = data?.equipment ?? []
  const reviews = data?.reviews ?? []
  const filteredReviews = reviews.filter((row) => {
  const ratingMatch =
    reviewRating === 'all' || row.rating === Number(reviewRating)

  const reviewDate = dayKey.format(Date.parse(row.time))
  const today = dayKey.format(Date.now())

  let dateMatch = true

  if (reviewPeriod !== 'all') {
    const days = Number(reviewPeriod)
    const cutoff = dayKey.format(Date.now() - (days - 1) * dayMs)

    dateMatch = reviewDate >= cutoff && reviewDate <= today
  }

  return ratingMatch && dateMatch
})

  const reviewCount = reviews.length
  const averageRating = reviewCount
    ? total(reviews.map((row) => row.rating)) / reviewCount
    : 0

  const ratingCounts = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: reviews.filter((row) => row.rating === rating).length,
  }))

  return (
    <Office
      kind="pemilik"
      name={name}
      views={views}
      active={tab}
      select={(key) => setTab(key as View)}
    >
      {error && (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-blush p-3 text-sm font-bold text-wine"
        >
          {error}{' '}
          <button className="min-h-11 underline" onClick={load}>
            Muat ulang
          </button>
        </p>
      )}

      {!data && !error && (
        <p role="status" className="text-sm text-muted">
          Memuat laporan Sirangu…
        </p>
      )}

      {data && tab === 'finance' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Ringkasan pendapatan dari pesanan yang sudah selesai.
            </p>

            <label className="flex items-center gap-2 text-sm font-semibold">
              Periode
              <select
                className={`${field} w-auto`}
                value={period}
                onChange={(e) => setPeriod(Number(e.target.value))}
              >
                <option value={7}>7 hari</option>
                <option value={30}>30 hari</option>
                <option value={90}>90 hari</option>
              </select>
            </label>
          </div>

          <Metrics
            values={[
              ['Pendapatan', rupiah(revenue)],
              ['Total HPP', hpp == null ? 'Belum lengkap' : rupiah(hpp)],
              ['Laba kotor', hpp == null ? 'Belum lengkap' : rupiah(revenue - hpp)],
              ['Pesanan selesai', sales.length],
            ]}
          />

          <h2 className="mb-2 font-bold">Riwayat Penjualan</h2>

          <Table
            titles={['Pesanan', 'Tanggal', 'Pembayaran', 'Pendapatan', 'HPP', 'Laba kotor']}
            rows={sales.map((row) => [
              row.number,
              date.format(Date.parse(row.time)),
              row.method === 'cash' ? 'Cash' : 'Non Cash',
              rupiah(row.total),
              row.cost == null ? '—' : rupiah(row.cost),
              row.cost == null ? '—' : rupiah(row.total - row.cost),
            ])}
          />
        </>
      )}

      {data && tab === 'materials' && (
        <>
          <p className="text-sm text-muted">
            Saldo berdasarkan pencatatan stok Pegawai.
          </p>

          <Metrics
            values={[
              ['Bahan aktif', materials.length],
              ['Stok cukup', materials.filter((row) => row.stock > row.minimum).length],
              ['Perlu restok', materials.filter((row) => row.stock <= row.minimum).length],
            ]}
          />

          <Table
            titles={['Bahan', 'Stok tersedia', 'Stok minimum', 'Status']}
            rows={materials.map((row) => [
              row.name,
              stock(row.stock, row.unit),
              stock(row.minimum, row.unit),
              <Badge green={row.stock > row.minimum}>
                {row.stock > row.minimum
                  ? 'Aman'
                  : row.stock === 0
                    ? 'Habis'
                    : 'Stok menipis'}
              </Badge>,
            ])}
          />
        </>
      )}

      {data && tab === 'equipment' && (
        <>
          <p className="text-sm text-muted">
            Daftar peralatan dan kondisi terakhir yang dicatat Admin.
          </p>

          <Metrics
            values={[
              ['Jenis peralatan', equipment.length],
              ['Belum diperiksa', equipment.filter((row) => row.condition === 'Belum diperiksa').length],
            ]}
          />

          <Table
            titles={['Peralatan', 'Jumlah', 'Kondisi']}
            rows={equipment.map((row) => [
              row.name,
              row.quantity,
              <Badge green={row.condition.toLowerCase() === 'baik'}>
                {row.condition}
              </Badge>,
            ])}
          />
        </>
      )}

      {data && tab === 'forecast' && (
        <>
          <p className="text-sm text-muted">
            Estimasi 7 hari ke depan berdasarkan rata-rata penjualan 7 hari terakhir,
            termasuk hari tanpa transaksi.
          </p>

          <Metrics
            values={[
              ['Proyeksi 7 hari', priorWeek.length ? rupiah(average * 7) : '—'],
              ['Per hari', priorWeek.length ? rupiah(average) : '—'],
            ]}
          />

          <h2 className="mb-2 font-bold">Prediksi penjualan 7 hari ke depan</h2>

          {priorWeek.length ? (
            <div
              className={`${panel} grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 lg:grid-cols-7`}
              aria-label="Proyeksi pendapatan harian"
            >
              {forecast.map((label) => (
                <div
                  key={label}
                  className="grid min-w-0 justify-items-center gap-2 text-center text-sm"
                >
                  <strong className="break-all">{rupiah(average)}</strong>
                  <div aria-hidden className="h-28 w-10 rounded-t-lg bg-[#ae4942]" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className={`${panel} p-5 text-sm text-muted`}>
              Belum ada pesanan selesai dalam 7 hari terakhir untuk membuat perkiraan.
            </p>
          )}

          <h2 className="mt-5 mb-2 font-bold">Kebutuhan Restok</h2>

          <Table
            titles={['Bahan', 'Stok tersedia', 'Stok minimum', 'Selisih ke minimum']}
            rows={materials.map((row) => [
              row.name,
              stock(row.stock, row.unit),
              stock(row.minimum, row.unit),
              stock(Math.max(0, row.minimum - row.stock), row.unit),
            ])}
          />
        </>
      )}


{data && tab === 'reviews' && (() => {
  const reviewCount = reviews.length
  const averageRating = reviewCount
    ? total(reviews.map((row) => row.rating)) / reviewCount
    : 0

  const todayKey = dayKey.format(Date.now())

  const todayReviews = reviews.filter(
    (row) => dayKey.format(Date.parse(row.time)) === todayKey,
  )

  const ratingCounts = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: reviews.filter((row) => row.rating === rating).length,
  }))

  const tagCounts = Object.entries(
    reviews.reduce<Record<string, number>>((acc, row) => {
      row.tags.forEach((tag) => {
        acc[tag] = (acc[tag] || 0) + 1
      })
      return acc
    }, {}),
  ).sort((a, b) => b[1] - a[1])

  const stars = (rating: number) => (
    <span className="tracking-wider text-[#e9bd43]">
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Ulasan Pelanggan</h2>
          <p className="text-xs text-muted">
            {date.format(Date.now())}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className={`${panel} p-5`}>
          <p className="text-sm font-semibold">Rata-rata Rating Ulasan</p>
          <div className="mt-2 flex items-center gap-3">
            <strong className="text-3xl">{averageRating.toFixed(1)}</strong>
            <div>
              <p className="text-sm text-muted">dari 5.0</p>
              {stars(Math.round(averageRating))}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">
            Total {reviewCount} ulasan pelanggan
          </p>
        </div>

        <div className={`${panel} p-5`}>
          <p className="text-sm font-semibold">Ulasan Hari Ini</p>
          <strong className="mt-2 block text-3xl">
            {todayReviews.length} Ulasan Baru
          </strong>
          <p className="mt-2 text-xs text-muted">
            {todayReviews.length
              ? `${todayReviews.length} pelanggan memberi ulasan hari ini`
              : 'Belum ada ulasan baru hari ini'}
          </p>
        </div>
      </div>

      <div className={`${panel} grid gap-6 p-5 lg:grid-cols-2`}>
        <section>
          <h3 className="mb-4 font-bold">Distribusi Rating</h3>
          <div className="space-y-4">
            {ratingCounts.map(({ rating, count }) => (
              <div key={rating} className="flex items-center gap-3 text-sm">
                <span className="w-10 shrink-0">{rating} ⭐</span>
                <div className="h-4 flex-1 overflow-hidden rounded-full bg-[#f4e8df]">
                  <div
                    className="h-full rounded-full bg-[#a52d24]"
                    style={{
                      width: `${reviewCount ? count / reviewCount * 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="w-20 text-right text-xs text-muted">
                  {count} ({reviewCount ? Math.round(count / reviewCount * 100) : 0}%)
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <h3 className="mb-4 font-bold">Tren Kepuasan</h3>
          {tagCounts.length ? (
            <div className="flex flex-wrap gap-2">
              {tagCounts.map(([tag, count]) => (
                <span
                  key={tag}
                  className="rounded-full border border-[#ead9cd] bg-[#fbf2e9] px-3 py-2 text-xs font-semibold text-[#713c2d]"
                >
                  {tag} ({count})
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">
              Belum ada tag kepuasan dari pelanggan.
            </p>
          )}
          <p className="mt-4 text-xs text-muted">
            Tag ditampilkan berdasarkan jumlah kemunculan pada ulasan pelanggan.
          </p>
        </section>
      </div>

      <section>
        <h3 className="mb-1 font-bold">Riwayat Ulasan Pelanggan</h3>

        <p className="mb-3 text-xs text-muted">
          Daftar feedback, rating, dan saran dari pelanggan.
        </p>

        <div className={`${panel} mb-3 flex flex-wrap items-center gap-3 p-4`}>
          <label className="flex items-center gap-2 text-sm font-semibold">
            Rating
            <select
              className={`${field} w-auto`}
              value={reviewRating}
              onChange={(e) => setReviewRating(e.target.value)}
            >
              <option value="all">Semua Rating</option>
              <option value="5">5 Bintang</option>
              <option value="4">4 Bintang</option>
              <option value="3">3 Bintang</option>
              <option value="2">2 Bintang</option>
              <option value="1">1 Bintang</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm font-semibold">
            Periode
            <select
              className={`${field} w-auto`}
              value={reviewPeriod}
              onChange={(e) => setReviewPeriod(e.target.value)}
            >
              <option value="all">Semua Waktu</option>
              <option value="7">7 Hari Terakhir</option>
              <option value="30">30 Hari Terakhir</option>
            </select>
          </label>

          <span className="text-sm text-muted">
            Menampilkan {filteredReviews.length} dari {reviews.length} ulasan
          </span>
        </div>

       {filteredReviews.length ? (
          <div className={`${panel} overflow-x-auto`}>
            <table className="w-full min-w-[750px] border-collapse text-left text-sm">
              <thead className="bg-[#f8e9df] text-[#65392c]">
                <tr>
                  {['No Pesanan', 'Tanggal & Jam', 'Rating', 'Yang Disukai', 'Ulasan/Saran'].map((title) => (
                    <th key={title} className="px-4 py-3 font-bold">
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredReviews.map((row) => (
                  <tr key={row.id} className="border-t border-[#eaded5] align-top">
                    <td className="px-4 py-4 font-bold">
                      {row.number}
                      <p className="mt-1 text-xs font-normal text-muted">
                        Take away
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {date.format(Date.parse(row.time))}
                    </td>
                    <td className="px-4 py-4">
                      {stars(row.rating)}
                      <p className="mt-1 text-xs text-muted">
                        {row.rating}/5
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {row.tags.length
                        ? row.tags.map((tag) => (
                            <span key={tag} className="mb-1 mr-1 inline-block rounded-full bg-[#f8eee5] px-2 py-1 text-xs">
                              {tag}
                            </span>
                          ))
                        : '—'}
                    </td>
                    <td className="max-w-[260px] whitespace-pre-wrap break-words px-4 py-4">
                      {row.text.trim() || 'Tidak ada komentar'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={`${panel} p-5 text-sm text-muted`}>
            Belum ada ulasan pelanggan yang masuk.
          </p>
        )}
      </section>
    </div>
  )
})()}
    </Office>
  )
}
