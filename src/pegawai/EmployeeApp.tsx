'use client'

import StaffLogin, { BrandImage, useStaffLogout } from '@/lib/StaffLogin'
import { callSirangu } from '@/lib/sirangu-client'
import type { OrderView } from '@/lib/sirangu-client'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

const bg = 'bg-[#fff8f0]'
const primary = 'min-h-11 rounded-[11px] bg-sirangu px-5 py-2 font-bold text-white hover:bg-wine'
const field = 'mt-1.5 min-h-11 w-full min-w-0 rounded-[10px] border border-[#c4bcbc] bg-white px-3 py-2 text-base placeholder:text-[#706565]'
const content = 'mx-auto w-full max-w-[1720px] px-4 py-7 sm:px-8'
const heading = 'text-[clamp(24px,3vw,32px)] leading-tight font-bold text-black'
const currency = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
})

const money = (value: number) =>
  `Rp${currency.format(Math.round(value))}`
const when = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const dateValue = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const pages = [
  { id: 'orders', name: 'Pesanan', description: 'Kelola pesanan masuk dan transaksi kasir.' },
  { id: 'stock', name: 'Stok', description: 'Pantau sisa bahan dan porsi yang tersedia.' },
  { id: 'materials', name: 'Catat Bahan', description: 'Perbarui dan catat bahan baku yang digunakan.' },
] as const
type Page = (typeof pages)[number]['id']

const stages = [
  { id: 'verify', tab: 'Verifikasi Pembayaran', title: 'Verifikasi Pembayaran', description: 'Cek pembayaran terima uang cash atau QRIS yang masuk.', color: 'bg-[#ffdfb8]', action: 'Verifikasi Pembayaran' },
  { id: 'processing', tab: 'Diproses', title: 'Pesanan Diproses', description: 'Siapkan pesanan yang pembayarannya sudah diverifikasi.', color: 'bg-[#e9c8c1]', action: 'Tandai Selesai' },
  { id: 'finished', tab: 'Selesai', title: 'Pesanan Selesai', description: 'Pesanan selesai dan siap diambil pelanggan.', color: 'bg-[#caeac8]', action: 'Siap diambil pelanggan' },
] as const
type Stage = (typeof stages)[number]['id']
type OrderLine = { name: string; quantity: number; price: number }
type Order = { id: string; number: string; method: 'Cash' | 'Non Cash'; time: number; lines: OrderLine[]; stage: Stage }

type Material = {id: string; name: string; unit: string; amount: number; minimum: number}
const forms = [
  { id: 'incoming', title: 'Catat stok masuk', description: 'Dipakai saat bahan baru datang', quantity: 'Jumlah masuk', example: 'Contoh 5', note: 'Catatan (opsional)', noteExample: 'Contoh : beli di pasar', action: 'Simpan stok masuk' },
  { id: 'usage', title: 'Catat Penggunaan bahan baku', description: 'Dipakai saat bahan diambil untuk dimasak', quantity: 'Jumlah dipakai', example: 'Contoh 2', note: 'Catatan (opsional)', noteExample: 'Contoh : untuk pesanan 003', action: 'Simpan Penggunaan' },
  { id: 'adjust', title: 'Perbarui Stok', description: 'Dipakai saat hasil hitung langsung berbeda', quantity: 'Stok sebenarnya', example: 'Contoh 2', note: 'Alasan Perubahan', noteExample: 'Contoh : bahan rusak', action: 'Perbarui Stok' },
] as const
type FormMode = (typeof forms)[number]
type StockEntry = { id: string; name: string; mode: FormMode['id']; amount: number; unit: string; date: string; note: string }

function Logo({ className }: { className: string }) {
  return <div className={className}><BrandImage size={108} /></div>
}

function Icon({ name }: { name: 'person' | 'check' }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 sm:size-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {name === 'person' ? <path d="M2 22v-3a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v3M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z" /> : <path d="m4 12 5 5L20 6" />}
  </svg>
}

function LiveMessage({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div role={error ? 'alert' : 'status'} className={`rounded-[11px] px-4 py-3 text-sm font-bold sm:text-base ${error ? 'bg-[#fae2d9] text-wine' : 'bg-[#daf0da] text-[#205d23]'}`}>{children}</div>
}

function Welcome({ open, logout, staffName }: { staffName: string; open: (page: Page) => void; logout: () => void }) {
  return <main className={`min-h-dvh lg:grid lg:grid-cols-[minmax(270px,32.4%)_1fr] ${bg}`}>
    <aside className="flex flex-col bg-sirangu px-5 py-6 text-white lg:min-h-dvh lg:rounded-r-[20px] lg:pt-[66px] lg:pb-8">
      <div className="flex items-center justify-center gap-3 lg:flex-col lg:gap-3.5">
        <Logo className="size-14 lg:size-[108px]" />
        <p className="text-lg">Dapur dan Kasir</p>
      </div>
      <nav aria-label="Menu Pegawai" className="mt-5 grid grid-cols-3 gap-2 lg:mt-8 lg:grid-cols-1 lg:gap-[46px]">
        {pages.map((page) => <button key={page.id} type="button" className="min-h-11 rounded-[10px] border border-[#ead7d3] bg-white px-1.5 text-sm font-bold text-black hover:bg-[#ffeedf] lg:min-h-[55px] lg:text-[22px]" onClick={() => open(page.id)}>{page.name}</button>)}
      </nav>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 lg:mt-auto lg:pt-8">
        <span className="flex items-center gap-2 font-bold lg:gap-3 lg:text-[25px]"><Icon name="person" />{staffName}</span>
        <button type="button" onClick={logout} className="min-h-11 px-2 text-sm font-bold underline">Keluar</button>
      </div>
    </aside>
    <div className="px-5 pt-10 pb-10 sm:px-10 lg:pt-[clamp(76px,10vw,126px)]">
      <h1 className="mx-auto max-w-[800px] text-center font-serif text-[clamp(26px,2.85vw,48px)] leading-[1.5] font-bold text-black">Selamat datang di halaman Dapur dan Kasir Sirangu!</h1>
      <section className="mx-auto mt-9 max-w-[680px] rounded-[21px] border-t-[9px] border-sirangu bg-[#fffafa] px-5 pt-8 pb-7 sm:px-10 lg:mt-[clamp(45px,7vw,86px)]">
        <h2 className="mx-auto mb-7 max-w-[490px] text-center text-lg leading-tight font-bold text-black sm:mb-10">Silahkan pilih menu pesanan, stok, atau catat bahan di panel sebelah kiri untuk memulai</h2>
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-7">
          {pages.map((page) => <button key={page.id} type="button" onClick={() => open(page.id)} className={`rounded-[10px] border border-sirangu px-4 py-2.5 text-left text-black hover:bg-[#ffeedf] ${bg}`}>
            <strong className="block text-base">{page.name}</strong><span className="mt-1 block text-sm leading-snug">{page.description}</span>
          </button>)}
        </div>
      </section>
    </div>
  </main>
}

function StaffHeader({ page, open, logout, staffName }: { staffName: string; page: Page; open: (page: Page | 'home') => void; logout: () => void }) {
  return <header className="bg-white">
    <div className="mx-auto grid max-w-[1720px] grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 px-4 py-2.5 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
      <button type="button" onClick={() => open('home')} aria-label="Beranda Pegawai Sirangu" className="flex w-fit min-w-0 items-center gap-2.5 rounded-[10px] text-left sm:gap-[21px]">
        <Logo className="size-12 sm:size-[69px]" />
        <span><strong className="block text-lg leading-tight text-sirangu">Sirangu</strong><span className="block text-sm text-muted">Dapur dan Kasir</span></span>
      </button>
      <nav aria-label="Menu Pegawai" className="order-last col-span-2 flex flex-wrap gap-x-1 lg:order-none lg:col-span-1 lg:justify-center lg:gap-x-2">
        {pages.map((item) => <button key={item.id} type="button" aria-current={page === item.id ? 'page' : undefined} onClick={() => open(item.id)}
          className={`min-h-11 rounded-[16px] px-3 text-sm font-bold sm:text-lg ${page === item.id ? 'bg-[#f5e1d2] text-sirangu' : 'text-black hover:bg-[#fff2e8]'}`}>{item.id === 'materials' ? 'Catat bahan' : item.name}</button>)}
      </nav>
      <div className="flex items-center justify-end gap-3 lg:gap-5">
        <span className="hidden text-base text-black sm:inline">{staffName}</span>
        <button type="button" className={primary} onClick={logout}>Keluar</button>
      </div>
    </div>
  </header>
}

function OrderCard({ order, advance }: { order: Order; advance: () => void }) {
  const stage = stages.find((item) => item.id === order.stage)!
  const total = order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const finished = order.stage === 'finished'
  const paymentLabel = order.stage === 'verify' ? 'belum dibayar' : finished ? 'selesai' : 'sudah dibayar'
  return <article className="overflow-hidden rounded-[21px] bg-white text-black">
    <div className="flex flex-wrap items-start justify-between gap-x-2 px-4 pt-3 pb-4">
      <div><h2 className="mb-1.5 ps-2 text-2xl font-bold text-sirangu">{order.number}</h2><span className="inline-block rounded-[10px] bg-[#ffba59] px-2.5 py-1 text-sm font-bold">Take away</span></div>
      <time dateTime={new Date(order.time).toISOString()} className="text-sm">Masuk {when.format(order.time)}</time>
    </div>
    <ul className="grid gap-2 border-y border-[#c4b2b2] px-4 py-3 text-sm text-muted sm:px-5 sm:text-base">
      {order.lines.map((line) => <li key={line.name} className="flex justify-between gap-2"><span>{line.quantity} x {line.name}</span><span className="shrink-0">{money(line.price * line.quantity)}</span></li>)}
    </ul>
    <div className="px-3 pt-2 pb-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <strong className="text-base">Total {money(total)}</strong>
        <span className={`rounded-full px-2 py-0.5 text-xs leading-tight font-bold ${finished ? 'bg-[#215d21] text-white' : order.stage === 'verify' ? 'bg-[#faebd0] text-ink' : 'bg-[#e9c8c1] text-ink'}`}>{order.method} - {paymentLabel}</span>
      </div>
      {finished
        ? <p className="mx-2 mt-2 rounded-full bg-[#a9e3ab] px-2 py-2 text-center text-sm font-bold" >{stage.action}</p>
        : <button type="button" onClick={advance} aria-label={`${stage.action} pesanan ${order.number}`} className={`${primary} mx-auto mt-2 block w-[92%] rounded-full px-2 text-sm`}>{stage.action}</button>}
    </div>
  </article>
}

function MaterialForm({ form, stock, onSave }: { form: FormMode; stock: Material[]; onSave: (mode: FormMode['id'], id: string, amount: number, date: string, note: string) => Promise<string | undefined> }) {
  const [id, setId] = useState(stock[0].id)
  const [date, setDate] = useState(() => dateValue())
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
const selected = stock.find((material) => String(material.id) === String(id)) ?? stock[0]

if (!selected) return null
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const element = event.currentTarget
    const data = new FormData(element)
    const raw = String(data.get('amount') ?? '').trim()
    const amount = Number(raw)
    const note = String(data.get('note') ?? '').trim()
    if (!raw || !Number.isFinite(amount) || (form.id === 'adjust' ? amount < 0 : amount <= 0)) {
      setMessage({ error: true, text: form.id === 'adjust' ? 'Masukkan jumlah stok nol atau lebih.' : 'Masukkan jumlah lebih dari nol.' })
      return
    }
    console.log('BAHAN DIPILIH:', {
  id: selected.id,
  nama: selected.name,
  satuan: selected.unit,
})
    const error = await onSave(form.id, selected.id, amount, form.id === 'incoming' ? date : dateValue(), note)
    setMessage(error ? { error: true, text: error } : { error: false, text: `${selected.name} berhasil dicatat.` })
    if (!error) element.reset()
  }
  return <form className="rounded-[16px] bg-white p-5 text-black sm:p-6" onSubmit={submit}>
    <h2 className="text-xl leading-tight font-bold">{form.title}</h2>
    <p className="mt-1 text-sm text-muted">{form.description}</p>
    <div className="mt-5 grid gap-3.5">
      <label className="text-sm font-bold">Bahan
        <select name="material" value={id} onChange={(event) => { setId(event.target.value); setMessage(null) }} className={`${field} font-normal`}>
          {stock.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className="text-sm font-bold">{form.quantity} ({selected.unit})
        <input name="amount" className={`${field} font-normal`} type="number" inputMode={selected.unit === 'kg' ? 'decimal' : 'numeric'} step={selected.unit === 'kg' ? '0.01' : '1'} min={form.id === 'adjust' ? 0 : selected.unit === 'kg' ? 0.01 : 1} max={999999} required placeholder={form.example} />
      </label>
      {form.id === 'incoming' && <label className="text-sm font-bold">Tanggal
        <input type="date" name="date" className={`${field} font-normal`} value={date} onChange={(event) => setDate(event.target.value)} max={dateValue()} required />
      </label>}
      <label className="text-sm font-bold">{form.note}
        <input name="note" className={`${field} font-normal`} placeholder={form.noteExample} maxLength={160} required={form.id === 'adjust'} />
      </label>
    </div>
    <button type="submit" className={`${primary} mt-5 w-full rounded-full`}>{form.action}</button>
    {message && <div className="mt-3"><LiveMessage error={message.error}>{message.text}</LiveMessage></div>}
  </form>
}

function StockView({ stock, log, openForms }: { stock: Material[]; log: StockEntry[]; openForms: () => void }) {
  return <>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className={heading}>Stok</h1><p className="mt-2 text-base text-muted">Pantau sisa bahan dan porsi yang tersedia.</p></div>
      <button type="button" className={primary} onClick={openForms}>Catat Bahan</button>
    </div>
    <section className="mt-6 rounded-[16px] bg-white p-4 sm:p-6">
      <h2 className="text-xl font-bold text-black">Stok Bahan</h2>
      <ul className="mt-3 divide-y divide-[#e6d9d2]">
        {stock.map((item) => {
          const state = item.amount === 0 ? 'Habis' : item.amount <= item.minimum ? 'Menipis' : 'Tersedia'
          return <li key={item.id} className="grid items-center gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(100px,1fr)_120px] sm:gap-3">
            <strong>{item.name}</strong><span>{currency.format(item.amount)} {item.unit}</span>
            <span className={`w-fit rounded-full px-3 py-1 text-sm font-bold ${state === 'Habis' ? 'bg-blush text-wine' : state === 'Menipis' ? 'bg-[#ffdfb8] text-ink' : 'bg-[#caeac8] text-[#215d21]'}`}>{state}</span>
          </li>
        })}
      </ul>
    </section>
    <section className="mt-5 rounded-[16px] bg-white p-4 sm:p-6">
      <h2 className="text-xl font-bold text-black">Riwayat Pencatatan</h2>
      {log.length === 0 ? <p className="mt-2 text-sm text-muted">Belum ada perubahan stok pada sesi ini.</p> : <ul className="mt-2 divide-y divide-[#e6d9d2]">
        {log.map((entry) => <li key={entry.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 text-sm">
          <span className="min-w-0 break-words"><strong>{entry.name}</strong> · {entry.mode === 'incoming' ? 'Stok masuk' : entry.mode === 'usage' ? 'Penggunaan' : 'Koreksi stok'}{entry.note && <span className="block text-muted">{entry.note}</span>}</span>
          <span className="text-muted">{entry.date} · {entry.mode === 'incoming' ? '+' : entry.mode === 'usage' ? '−' : '='}{currency.format(entry.amount)} {entry.unit}</span>
        </li>)}
      </ul>}
    </section>
  </>
}

export default function EmployeeApp({ name }: { name: string }) {
  const session = useStaffLogout()
  const [page, setPage] = useState<Page | 'home'>('home')
  const [stage, setStage] = useState<Stage>('verify')
  const [orders, setOrders] = useState<Order[]>([])
  const [stock, setStock] = useState<Material[]>([])
  const [log, setLog] = useState<StockEntry[]>([])
  const [feedback, setFeedback] = useState('')
  const [problem, setProblem] = useState('')
  const [loading, setLoading] = useState(true)
  const contentRef = useRef<HTMLElement>(null)

  async function load() {
    const data = await callSirangu<{ orders: OrderView[]; stock: Material[]; log: StockEntry[] }>('operations')
    setOrders(data.orders.map((order) => ({ ...order, time: Date.parse(order.time), method: order.method === 'cash' ? 'Cash' : 'Non Cash' })))
    setStock(data.stock); setLog(data.log); setProblem('')
  }

 useEffect(() => {
  if (page === 'home' || session.signedOut) return

  const check = () => {
    load()
      .catch((err) => setProblem(err.message))
      .finally(() => setLoading(false))
  }

  check()

  const timer = window.setInterval(check, 3000)

  return () => window.clearInterval(timer)
}, [page, session.signedOut])
  useEffect(() => {
    window.scrollTo(0, 0)
    contentRef.current?.focus({ preventScroll: true })
  }, [page])

  function open(next: Page | 'home') {
    setFeedback(''); setPage(next)
  }

  async function advance(order: Order) {
    if (order.stage === 'finished') return
    try {
      await callSirangu('operations', 'POST', { action: 'advance', id: order.id, stage: order.stage === 'verify' ? 'processing' : 'finished' })
      await load()
      setFeedback(order.stage === 'verify' ? `Pembayaran pesanan ${order.number} diverifikasi. Pesanan masuk ke Diproses.` : `Pesanan ${order.number} ditandai selesai.`)
      contentRef.current?.focus({ preventScroll: true })
    } catch (err) { setProblem((err as Error).message) }
  }

  async function saveStock(mode: FormMode['id'], id: string, amount: number, date: string, note: string) {
    try {
      await callSirangu('operations', 'POST', { action: 'stock', id, mode, amount, date, note })
      await load()
    } catch (err) { return (err as Error).message }
  }

  if (session.signedOut) return <StaffLogin role="pegawai" signedOut />
  if (page === 'home') return <><Welcome open={open} logout={session.logout} staffName={name} />{session.message && <LiveMessage error>{session.message}</LiveMessage>}</>

  const activeStage = stages.find((item) => item.id === stage)!
  const visibleOrders = orders.filter((order) => order.stage === stage)

  return <div className={`min-h-dvh ${bg}`}>
    <StaffHeader page={page} open={open} logout={session.logout} staffName={name} />
    <main ref={contentRef} tabIndex={-1} className={`${content} outline-none`}>
      {(problem || session.message) && <div className="mb-3"><LiveMessage error>{problem || session.message}</LiveMessage></div>}
      {page === 'orders' && <>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-5">
          <div><h1 className={heading}>{activeStage.title}</h1><p className="mt-2 text-base text-muted sm:text-lg">{activeStage.description}</p></div>
          <nav aria-label="Status pesanan" className="flex flex-wrap gap-2 sm:gap-3">
            {stages.map((item) => <button key={item.id} type="button" onClick={() => { setStage(item.id); setFeedback('') }} aria-pressed={stage === item.id}
              className={`min-h-11 rounded-[10px] px-3 text-sm font-bold text-black sm:px-4 sm:text-base ${item.color} ${stage === item.id ? 'underline decoration-sirangu underline-offset-4' : ''}`}>{item.tab}</button>)}
          </nav>
        </div>
        {feedback && <div className="mt-4 max-w-[700px]"><LiveMessage>{feedback}</LiveMessage></div>}
        <div className="mt-6 grid max-w-[1110px] grid-cols-1 gap-x-7 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleOrders.map((order) => <OrderCard key={order.number} order={order} advance={() => advance(order)} />)}
          {visibleOrders.length === 0 && <p className="rounded-[16px] bg-white p-5 text-sm text-muted sm:col-span-2">{loading ? 'Memuat pesanan…' : 'Tidak ada pesanan dalam status ini.'}</p>}
        </div>
      </>}
      {page === 'stock' && <StockView stock={stock} log={log} openForms={() => open('materials')} />}
      {page === 'materials' && <>
        <h1 className={heading}>Catat Bahan</h1>
        <div className="mt-7 grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3 xl:gap-12">
          {stock.length ? forms.map((form) => <MaterialForm key={form.id} form={form} stock={stock} onSave={saveStock} />) : <p className="text-sm text-muted">{loading ? 'Memuat bahan…' : 'Belum ada bahan aktif. Tambahkan bahan di halaman Admin.'}</p>}
        </div>
      </>}
    </main>
  </div>
}
