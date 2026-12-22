'use client'

import Image from 'next/image'
import { callSirangu } from '@/lib/sirangu-client'
import type { MenuCard, OrderView } from '@/lib/sirangu-client'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

type Product = MenuCard
type Line = { key: string; menuId: string; customPrice?: number; name: string; price: number; quantity: number; note?: string }
type Screen = 'menu' | 'detail' | 'request' | 'cart' | 'saved' | 'payment' | 'status' | 'review'

const numberFormat = new Intl.NumberFormat('id-ID')
const rupiah = (value: number) => `Rp ${numberFormat.format(value)}`
const meal = 'Take away'
const reviews = ['Rasa enak', 'Pedas mantap', 'Porsi pas', 'Pelayanan ramah', 'Kemasan rapi', 'Cepat & hangat']
const ratingCopy = ['Sangat kurang puas', 'Kurang puas', 'Cukup puas', 'Puas', 'Sangat puas']

const panel = 'rounded-[10px] border border-rule bg-white'
const section = 'mx-auto w-full max-w-[710px] px-5 py-[18px] sm:px-7 sm:py-6'
const field = 'min-h-[50px] w-full rounded-[10px] border border-rule bg-white px-4 py-2 text-lg placeholder:text-muted'

function Photo({ name, file, className = '' }: { name: string; file: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return failed || !file
    ? <div className={`grid place-items-center bg-blush p-4 text-center text-sm text-wine ${className}`}>{name}</div>
    : <Image src={file} width={780} height={683} sizes="(min-width: 768px) 520px, 100vw" alt={name} onError={() => setFailed(true)} className={className} />
}

function Action({ children, onClick, outline = false, disabled, type = 'button', form }: {
  children: ReactNode; onClick?: () => void; outline?: boolean; disabled?: boolean; type?: 'button' | 'submit'; form?: string
}) {
  return <button type={type} form={form} onClick={onClick} disabled={disabled}
    className={`min-h-[55px] w-full rounded-full border px-4 py-2 font-display text-lg leading-tight font-bold disabled:cursor-not-allowed disabled:border-rule disabled:bg-rule disabled:text-[#4f4b4b] ${outline ? 'border-sirangu bg-white text-wine' : 'border-sirangu bg-sirangu text-white'}`}>
    {children}
  </button>
}

function Footer({ children }: { children: ReactNode }) {
  return <footer className="sticky bottom-0 z-10 mt-auto border-t border-rule bg-white">
    <div className="mx-auto grid w-full max-w-[710px] gap-2 px-5 pt-[10px] pb-[max(15px,env(safe-area-inset-bottom))] sm:px-7">{children}</div>
  </footer>
}

function Pill({ children, variant = 'yellow' }: { children: ReactNode; variant?: 'yellow' | 'pink' | 'gray' | 'pale' }) {
  const colors = { yellow: 'bg-marigold text-ink', pink: 'bg-blush text-wine', gray: 'bg-rule text-[#3d3939]', pale: 'bg-[#faebd0] text-ink' }
  return <span className={`inline-flex shrink-0 items-center rounded-full px-[10px] py-[3px] text-sm leading-tight font-bold ${colors[variant]}`}>{children}</span>
}

function Header({ title, menu, count = 0, onCart }: { title: string; menu?: boolean; count?: number; onCart?: () => void }) {
  return <header className="bg-white">
    <div className={`mx-auto flex max-w-[1080px] items-center ${menu ? 'gap-2 px-[10px] py-1 sm:px-7 sm:py-2' : 'gap-3.5 px-[10px] py-[11px] sm:px-7'}`}>
      <Photo name="Logo Sirangu" file="/images/logo%20sirangu.jpeg" className={`${menu ? 'size-[42px]' : 'size-[51px]'} shrink-0 rounded-full object-cover`} />
      <h1 className={menu ? 'text-base leading-tight font-bold text-sirangu' : 'font-display text-[23px] leading-tight font-bold text-black'}>{title}</h1>
      {menu && <button onClick={onCart} className="ml-auto min-h-11 rounded-full border-y-[7px] border-white bg-sirangu px-4 text-sm font-bold text-white">Keranjang ({count})</button>}
    </div>
  </header>
}

function Banner({ children, detail }: { children: ReactNode; detail?: string }) {
  return <div role="status" className="bg-success text-white">
    <div className="mx-auto flex min-h-12 max-w-[710px] items-center gap-5 px-8 py-2">
      <Icon kind="check" className="size-6 shrink-0" />
      <div><div className="font-bold">{children}</div>{detail && <div className="text-sm leading-tight">{detail}</div>}</div>
    </div>
  </div>
}

function Icon({ kind, className = 'size-4' }: { kind: 'plus' | 'minus' | 'check' | 'back' | 'down' | 'camera'; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'plus' && <path d="M12 5v14M5 12h14" />}
    {kind === 'minus' && <path d="M6 12h12" />}
    {kind === 'check' && <path d="m4 12 5 5L20 6" />}
    {kind === 'back' && <path d="m15 5-7 7 7 7" />}
    {kind === 'down' && <path d="m5 9 7 7 7-7" />}
    {kind === 'camera' && <><path d="M3 7h4l2-3h6l2 3h4v13H3Z" /><circle cx="12" cy="13" r="3" /></>}
  </svg>
}

function Quantity({ value, onChange, disabled = false }: { value: number; onChange: (quantity: number) => void; disabled?: boolean }) {
  return <div className="flex min-h-11 items-center justify-between gap-2 text-lg font-bold">
    <span className={disabled ? 'text-muted' : ''}>Jumlah</span>
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Kurangi jumlah" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} className="grid size-11 place-items-center rounded-full border-[4px] border-transparent bg-white bg-clip-padding text-ink outline-1 -outline-offset-[5px] outline-current disabled:text-muted"><Icon kind="minus" /></button>
      <output className="min-w-8 text-center tabular-nums" aria-live="polite">{value}</output>
      <button type="button" aria-label="Tambah jumlah" disabled={disabled || value >= 99} onClick={() => onChange(value + 1)} className="grid size-11 place-items-center rounded-full border-[4px] border-transparent bg-white bg-clip-padding text-ink outline-1 -outline-offset-[5px] outline-current disabled:text-muted"><Icon kind="plus" className="size-5" /></button>
    </div>
  </div>
}

function Choice({ name, checked, onChange, title, description }: {
  name: string; checked: boolean; onChange: () => void; title: string; description: string
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`flex w-full cursor-pointer items-start gap-[11px] rounded-[10px] border bg-white px-[14px] py-[10px] text-left ${
        checked ? 'border-wine' : 'border-rule'
      }`}
    >
      <span className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border ${
        checked ? 'border-sirangu' : 'border-gray-400'
      }`}>
        {checked && <span className="size-2.5 rounded-full bg-sirangu" />}
      </span>

      <span>
        <span className="block font-display text-lg leading-tight font-bold text-black">
          {title}
        </span>
        <span className="block text-[15px] leading-snug text-muted">
          {description}
        </span>
      </span>
    </button>
  )
}

function Summary({ lines, total, mode, orderNumber }: { lines: Line[]; total: number; mode: 'full' | 'saved' | 'status'; orderNumber: string }) {
  return <section aria-label="Ringkasan pesanan" className={`${panel} ${mode === 'full' ? 'px-[10px] py-3.5' : 'px-3 py-2.5'}`}>
    {mode !== 'status' && <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-black">
      <h2 className="font-display text-[17px] leading-tight font-bold">{mode === 'full' ? `Ringkasan pesanan – No. ${orderNumber}` : 'Pesanan kamu'}</h2>
      {mode === 'full' ? <Pill>{meal}</Pill> : <Pill variant="pale">Belum dibayar</Pill>}
    </div>}
    {lines.length === 0 && <p className="px-0.5 py-2 text-sm text-muted">Keranjangmu masih kosong.</p>}
    <ul className={`space-y-2 px-0.5 ${mode === 'status' ? 'text-[15px]' : mode === 'saved' ? 'text-sm text-muted' : 'text-base'}`}>
      {lines.map((line) => <li key={line.key} className="flex items-start justify-between gap-3 leading-snug">
        <span className="min-w-0 break-words">{line.quantity}x {line.name}{line.note && <span className="block text-sm text-muted">{line.note}</span>}</span>
        {mode !== 'saved' && <span className="shrink-0 whitespace-nowrap">{rupiah(line.price * line.quantity)}</span>}
      </li>)}
    </ul>
    <div className={`flex flex-wrap items-center justify-between gap-x-2 px-0.5 font-display text-lg font-bold text-black ${mode === 'full' ? 'mt-7 border-t border-rule py-2' : mode === 'saved' ? 'mt-3 border-t border-rule pt-2' : 'mt-2'}`}>
      <span>{mode === 'status' ? 'Total dibayar' : 'Total'}</span><span>{rupiah(total)}</span>
    </div>
  </section>
}

function Ticket({ number, date, compact = false }: { number: string; date: Date; compact?: boolean }) {
  const day = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
  const time = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)
  return <div className={`${panel} flex flex-col items-center text-center ${compact ? 'py-3' : 'py-6'}`}>
    <span className="text-base text-muted">Nomor pesanan</span>
    <strong className="my-1 font-display text-[45px] leading-none text-wine">{number}</strong>
    <Pill>{meal}</Pill>
    <time className="mt-3 text-sm text-muted" dateTime={date.toISOString()}>{day}. {time}</time>
  </div>
}

function ProductCard({ product, soldOut, onOpen }: { product: Product; soldOut: boolean; onOpen: () => void }) {
  return <article className="relative min-w-0 rounded-[10px] bg-white shadow-[0_4px_4px_#261b1552]">
    <button type="button" onClick={onOpen} className="absolute inset-0 z-10 rounded-[10px]" aria-label={`Lihat detail ${product.name}${soldOut ? ', habis' : ''}`} />
    <Photo name={product.name} file={product.image} className={`aspect-[1.84] w-full rounded-[10px] object-cover object-[center_58%] ${soldOut ? 'grayscale' : ''}`} />
    {soldOut && <div className="absolute top-1 left-1 rounded-full bg-[#555] px-2 py-0.5 text-xs font-bold text-white">Habis</div>}
    <div className={`px-2 pt-0.5 font-display ${soldOut ? 'text-muted' : 'text-ink'}`}>
      <h2 className="text-[13px] leading-tight font-semibold sm:text-base">{product.name}</h2>
      <div className="flex min-h-[37px] items-center justify-between gap-0.5">
        <span className="text-sm font-bold whitespace-nowrap sm:text-base">{rupiah(product.price)}</span>
        <button type="button" onClick={onOpen} disabled={soldOut} aria-label={`Pilih jumlah ${product.name}`} className={`relative z-20 -my-1 grid size-11 shrink-0 place-items-center rounded-full ${soldOut ? 'text-muted' : 'text-[#421d04]'}`}>
          <span className={`grid size-[27px] place-items-center rounded-full ${soldOut ? 'bg-rule' : 'bg-marigold'}`}><Icon kind="plus" /></span>
        </button>
      </div>
    </div>
  </article>
}

export default function App({ products }: { products: Product[] }) {
  const [screen, setScreen] = useState<Screen>('menu')
  const [active, setActive] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [lines, setLines] = useState<Line[]>([])
  const [requestMenu, setRequestMenu] = useState(products.find((item) => item.available && !item.drink)?.id ?? '')
  const [nominal, setNominal] = useState(15000)
  const [requestNote, setRequestNote] = useState('')
  const [requestSaved, setRequestSaved] = useState(false)
  const [addMore, setAddMore] = useState(false)
  const [payment, setPayment] = useState<'cash' | 'noncash'>('cash')
  const [date, setDate] = useState(() => new Date())
  const [order, setOrder] = useState<OrderView | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rating, setRating] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [review, setReview] = useState('')
  const [reviewSent, setReviewSent] = useState(false)
  const [showReviewPopup, setShowReviewPopup] = useState(false)
  async function sendReview(event: FormEvent) {
  event.preventDefault()

  if (busy) return

  setBusy(true)
  setError('')

  try {
    const { order } = await callSirangu<{ order: OrderView }>(
      'order',
      'PATCH',
      {
        rating,
        selectedTags: tags,
        text: review,
      },
    )

    setOrder(order)
    setReviewSent(true)
    setShowReviewPopup(true)
  } catch (err) {
    setError((err as Error).message)
  } finally {
    setBusy(false)
  }
}

  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  const isSoldOut = (id: string) => !products.find((product) => product.id === id)?.available
  const soldOut = active ? isSoldOut(active.id) : false
  const ready = order?.stage === 'finished'
  const showThankYouButton = order?.stage !== undefined && order.stage !== 'verify'
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const count = lines.reduce((sum, line) => sum + line.quantity, 0)
  const orderNumber = order?.number ?? '—'

  useEffect(() => {
    document.title = 'Sirangu — Pemesanan'
    document.documentElement.lang = 'id'
  }, [])

  useEffect(() => {
    if (first.current) { first.current = false; return }
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [screen])

  useEffect(() => {
    let alive = true
    callSirangu<{ order: OrderView | null }>('order').then(({ order }) => {
      if (!alive || !order) return
      setOrder(order)
      setDate(new Date(order.time))
      setPayment(order.method)
      setLines(order.lines.map((line, index) => ({ ...line, key: String(index) })))
      setReviewSent(order.reviewed)
      setScreen(order.stage === 'verify' ? 'payment' : 'status')
    }).catch(() => {})
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (screen !== 'payment' && screen !== 'status') return
    let alive = true
    async function check() {
      try {
        const { order } = await callSirangu<{ order: OrderView | null }>('order')
        if (alive && order) setOrder(order)
      } catch { /* Keep the last confirmed status on a transient network failure. */ }
    }
    const interval = window.setInterval(check, 2500)
    return () => { alive = false; window.clearInterval(interval) }
  }, [screen])

  async function checkout() {
    if (busy) return
    setBusy(true); setError('')
   console.log(JSON.stringify(lines.map(line => ({
  menuId: line.menuId,
  quantity: line.quantity,
  customPrice: line.customPrice,
  note: line.note,
})), null, 2))
    try {
      const { order } = await callSirangu<{ order: OrderView }>('order', 'POST', { lines: lines.map(({ menuId, quantity, customPrice, note }) => ({ menuId, quantity, customPrice, note })) })
      setOrder(order); setDate(new Date(order.time)); setPayment(order.method)
      setLines(order.lines.map((line, index) => ({ ...line, key: String(index) })))
      setScreen('saved')
    } catch (err) { setError((err as Error).message) }
    finally { setBusy(false) }
  }

  async function changePayment(method: 'cash' | 'noncash') {
    if (showThankYouButton) return

    setPayment(method)
    setError('')

    try {
      const { order } = await callSirangu<{ order: OrderView }>(
        'order',
        'PATCH',
        { method },
      )

      setPayment(order.method)
      setOrder(order)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  function put(line: Line) {
    setLines((previous) => previous.some((item) => item.key === line.key)
      ? previous.map((item) => item.key === line.key ? { ...item, quantity: item.quantity + line.quantity } : item)
      : [...previous, line])
  }

  function openProduct(product: Product) {
    setActive(product)
    setQuantity(1)
    setScreen('detail')
  }

  function openCart() {
    setAddMore(false)
    setScreen('cart')
  }

  function saveRequest(event: FormEvent) {
    event.preventDefault()
    if (nominal < 1 || requestSaved) return
    const product = products.find((item) => item.id === requestMenu)
    if (!product || isSoldOut(product.id)) return
    const note = requestNote.trim()
    put({ key: `request:${product.id}:${nominal}:${note}`, menuId: product.id, customPrice: nominal, name: product.name, price: nominal, quantity, note })
    setRequestSaved(true)
    window.scrollTo(0, 0)
  }

  async function newOrder() {
  setShowReviewPopup(false)
  setError('')
  setRating(0)
  setTags([])
  setReview('')
  setReviewSent(false)

  try {
    await callSirangu('order', 'DELETE')
  } catch (err) {
    setError((err as Error).message)
    return
  }

  setLines([])
  setOrder(null)
  setActive(null)
  setQuantity(1)
  setRequestSaved(false)
  setScreen('menu')
}

  const summary = (mode: 'full' | 'saved' | 'status') => <Summary lines={lines} total={total} mode={mode} orderNumber={orderNumber} />
  const ticket = (compact = false) => <Ticket number={orderNumber} date={date} compact={compact} />
  const completion = <Banner detail="Silakan diambil di kasir">Pesanan {orderNumber} sudah selesai!</Banner>
  const doneButton = <Action onClick={newOrder}>Pesan lagi</Action>

  return <main ref={main} tabIndex={-1} className="flex min-h-dvh w-full flex-col outline-none">
    {error && <p role="alert" className="mx-auto my-2 w-full max-w-[710px] bg-blush px-5 py-3 text-sm font-bold text-wine">{error}</p>}
    {screen === 'menu' && <>
      <Header title="Sirangu" menu count={count} onCart={openCart} />
      <div className="mx-auto w-full max-w-[1080px] px-5 pt-3 pb-[18px] sm:px-7 sm:pt-5">
        <div className="rounded-[10px] bg-sirangu px-3 pt-[11px] pb-[7px] text-white sm:p-5">
          <p className="mb-2 max-w-[205px] font-display text-[17px] leading-[1.17] font-bold sm:max-w-none sm:text-2xl">Tulang rangu ayam dan<br className="sm:hidden" /> ceker tanpa tulang,<br className="sm:hidden" /> Pesan tanpa antre.</p>
          <span className="inline-block rounded-full bg-marigold px-[15px] py-1 font-display text-sm font-bold text-ink">Semua pesanan take away</span>
        </div>
        <p className="mt-1.5 mb-[10px] px-0.5 text-sm leading-snug sm:my-4">Ketuk menu untuk melihat deskripsi sebelum menambahkan.</p>
        <div className="grid grid-cols-2 items-start gap-x-[10px] gap-y-6 px-0.5 md:grid-cols-3 md:gap-x-5">
          {!products.length && <p className="col-span-2 py-5 text-sm text-muted">Menu belum tersedia.</p>}
          {products.map((product) => <ProductCard key={product.id} product={product} soldOut={isSoldOut(product.id)} onOpen={() => openProduct(product)} />)}
        </div>
        <button disabled={!products.some((item) => item.available && !item.drink)} onClick={() => { setQuantity(1); setRequestSaved(false); setRequestMenu(products.find((item) => item.available && !item.drink)?.id ?? ''); setNominal(15000); setRequestNote(''); setScreen('request') }}
          className="mt-[18px] flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-sirangu bg-white px-3 font-display text-base font-bold text-wine"><Icon kind="plus" />Request menu sendiri</button>
      </div>
      <footer className="sticky bottom-0 z-10 mt-auto border-t border-rule bg-white">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-2 px-5 py-[9px] sm:px-7">
          <div aria-live="polite"><p className="text-sm leading-tight text-muted">{count} item</p><p className="font-display text-xl leading-tight font-bold">{rupiah(total)}</p></div>
          <button onClick={openCart} className="min-h-11 rounded-full bg-sirangu px-5 text-base font-bold text-white">Lihat Pesanan</button>
        </div>
      </footer>
    </>}

    {screen === 'detail' && active && <div key={active.id} className="flex flex-1 flex-col">
      <div className="mx-auto grid w-full max-w-[1080px] md:grid-cols-2 md:items-start md:gap-6 md:px-7 md:pt-6">
        <div className="relative overflow-hidden bg-blush md:rounded-[10px]" style={{ aspectRatio: `780 / ${active.height}` }}>
          <Photo name={active.name} file={active.image} className={`absolute inset-0 size-full object-cover ${soldOut ? 'grayscale' : ''}`} />
          <button onClick={() => setScreen('menu')} aria-label="Kembali ke menu" className={`absolute grid size-[max(44px,11.28%)] aspect-square place-items-center rounded-full bg-white text-[#222] ${active.offset ? 'top-[5.9%] left-[5.64%]' : 'top-[4.54%] left-[3.08%]'}`} style={{ height: 'auto' }}><Icon kind="back" className="size-5" /></button>
        </div>
        <div className="px-3 pt-4 pb-6 md:px-0 md:pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 font-display text-2xl leading-tight">
            <h1 className="font-semibold">{active.name}</h1><strong className={soldOut ? 'text-muted' : 'text-wine'}>{rupiah(active.price)}</strong>
          </div>
          <div className="mt-3 flex flex-wrap gap-3.5">
            <Pill variant={soldOut ? 'gray' : 'pink'}>{active.drink ? 'Minuman' : 'Makanan'}</Pill><Pill variant={soldOut ? 'gray' : 'yellow'}>{meal}</Pill>
          </div>
          {soldOut && <div className="mt-4 rounded-[10px] bg-blush px-4 py-3 text-wine"><strong>Mohon maaf, menu ini sudah habis atau tidak tersedia</strong><br />Silahkan pilih menu lain.</div>}
          <h2 className="mt-3.5 text-lg font-bold">Deskripsi</h2>
          <p className={`mt-2 text-sm leading-snug ${active.drink ? 'font-bold' : ''}`}>{active.description}{!active.drink && ' Disajikan untuk dibawa pulang.'}</p>
          <div className="mt-7"><Quantity value={quantity} onChange={setQuantity} disabled={soldOut} /></div>
        </div>
      </div>
      <Footer>
        <Action disabled={soldOut} onClick={() => { put({ key: active.id, menuId: active.id, name: active.name, price: active.price, quantity }); setScreen('menu') }}>
          {soldOut ? 'Tambah ke pesanan' : `Tambah ke pesanan – ${rupiah(active.price * quantity)}`}
        </Action>
        {soldOut && <Action outline onClick={() => setScreen('menu')}>Pilih menu lain</Action>}
      </Footer>
    </div>}

    {screen === 'request' && <>
      <Header title="Request menu" />
      {requestSaved && <Banner>Pesananmu sudah tersimpan</Banner>}
      <form id="request-form" className={section} onSubmit={saveRequest}>
        <h2 className="font-display text-2xl leading-tight font-bold text-black">Request menu</h2>
        <p className="mt-2 text-lg leading-snug">Pilih menu Sirangu dan nominal sesuai porsi yang kamu inginkan.</p>
        <label className="mt-4 block text-lg font-bold" htmlFor="request-menu">Pilih menu</label>
        <div className="relative mt-1.5">
          <select id="request-menu" value={requestMenu} disabled={requestSaved} onChange={(event) => setRequestMenu(event.target.value)} className={`${field} appearance-none pr-11`}>
            {products.filter((item) => !item.drink && !isSoldOut(item.id)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select><Icon kind="down" className="pointer-events-none absolute top-1/2 right-5 size-4 -translate-y-1/2" />
        </div>
        <fieldset className="mt-3.5">
          <legend className="text-lg font-bold">Pilih nominal</legend>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-4">
            {[10000, 15000, 20000].map((amount) => <button key={amount} type="button" aria-pressed={amount === nominal} disabled={requestSaved} onClick={() => setNominal(amount)}
              className={`min-h-11 rounded-full border text-base sm:text-lg ${amount === nominal ? 'border-sirangu bg-sirangu font-bold text-white' : 'border-rule bg-white'}`}>{numberFormat.format(amount)}</button>)}
          </div>
        </fieldset>
        <div className="mt-8 px-1"><Quantity value={quantity} onChange={setQuantity} disabled={requestSaved} /></div>
        <label className="mt-8 block text-lg font-bold" htmlFor="request-note">Catatan tambahan (opsional)</label>
        <input id="request-note" className={`${field} mt-1.5`} value={requestNote} maxLength={160} placeholder="Contoh: lebih pedas, lebih asin" disabled={requestSaved} onChange={(event) => setRequestNote(event.target.value)} />
      </form>
      <Footer>
        <Action type="submit" form="request-form" disabled={!nominal || requestSaved}>Tambah ke pesanan – {rupiah(nominal * quantity)}</Action>
        <Action outline={!requestSaved} onClick={() => setScreen('menu')}>Kembali ke menu lainnya</Action>
      </Footer>
    </>}

    {screen === 'cart' && <>
      <Header title="Pesanan kamu" />
      <div className={section}>
        {summary('full')}
        {count > 0 && <fieldset className="mt-4 grid gap-5">
          <legend className="mb-2 font-display text-xl font-bold text-black">Mau tambah pesananan?</legend>
          <Choice name="more" checked={addMore} onChange={() => setAddMore(true)} title="Ya" description="Silahkan klik untuk menambah/merubah pesanan mu." />
          <Choice name="more" checked={!addMore} onChange={() => setAddMore(false)} title="Sudah" description="Silahkan klik untuk mengkonfirmasi pesananmu cukup." />
        </fieldset>}
        {addMore && lines.length > 0 && <ul aria-label="Ubah jumlah pesanan" className="mt-4 space-y-2">
          {lines.map((line) => <li key={line.key} className={`${panel} flex flex-wrap items-center justify-between gap-1 px-3 text-sm`}>
            <span>{line.quantity}x {line.name}</span>
            <button className="min-h-11 text-wine underline" aria-label={`Kurangi satu ${line.name} dari pesanan`} onClick={() => setLines((previous) => previous.flatMap((item) => item.key !== line.key ? [item] : item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : []))}>Kurangi 1</button>
          </li>)}
        </ul>}
      </div>
      <Footer>
        {(addMore || count === 0) && <Action onClick={() => setScreen('menu')}>Tambah menu lain</Action>}
        {count > 0 && <Action outline={addMore} disabled={busy} onClick={checkout}>Simpan Pesananmu</Action>}
      </Footer>
    </>}

    {screen === 'saved' && <>
      <Header title="Pesanan kamu" /><Banner>Pesananmu sudah tersimpan</Banner>
      <div className={`${section} space-y-6`}>
        {ticket()}{summary('saved')}
        <p className="mx-auto max-w-[280px] text-center text-sm leading-snug text-muted">Simpan nomor ini. Kamu akan memakainya saat mengambil pesanan.</p>
      </div>
      <Footer><Action onClick={() => setScreen('payment')}>Lanjut ke pembayaran</Action></Footer>
    </>}

    {screen === 'payment' && <>
      <Header title="Pembayaran" />
      <div className={`${section} space-y-5`}>
        {ticket(true)}{summary('full')}
        <fieldset className="grid gap-4">
          <legend className="mb-2 font-display text-xl leading-tight font-bold text-black">Pilih metode pembayaranmu</legend>
          <Choice name="payment" title="Cash" description="Bayar tunai di kasir" checked={payment === 'cash'} onChange={() => changePayment('cash')} />
          <Choice name="payment" title="Non Cash" description="QRIS atau transfer" checked={payment === 'noncash'} onChange={() => changePayment('noncash')} />
        </fieldset>
        <div className="rounded-[10px] border border-[#532709] bg-[#fbe8df] px-5 py-4 text-center text-sm text-[#532709]">
          {payment === 'cash' ? 'Silahkan datang ke kasir dan melakukan pembayaran. Kasir akan mengkonfirmasi pesanan kamu!' : 'Silakan datang ke kasir untuk memilih pembayaran QRIS atau transfer.'}

        </div>
      </div>
      <Footer>
        {showThankYouButton ? (
          <Action outline onClick={() => setScreen('status')}>
            Terima kasih sudah melakukan pembayaran! Klik aku
          </Action>
        ) : (
          <p role="status" className="py-2 text-center text-sm text-muted">
            Menunggu konfirmasi pembayaran dari karyawan…
          </p>
        )}
      </Footer>
    </>}

    {(screen === 'status' || screen === 'review') && <>
      <Header title={screen === 'review' ? 'Ulasan & Rating' : 'Pesanan kamu'} />
      {ready && completion}
      {screen === 'status' ? <>
        <div className={`${section} space-y-4`}>
          {ticket()}
          <div className="px-1">
            <h2 className="font-display text-xl leading-tight font-bold text-black">{ready ? 'Pesananmu sudah siap' : 'Pesananmu sedang dibuat'}</h2>
            <p className="mt-1 text-base leading-snug text-muted">{ready ? 'Tunjukan nomor pesanan ini ke kasir untuk mengambil pesanan.' : 'Tetap buka halaman ini. Status diperbarui saat Pegawai menandai pesanan selesai.'}</p>
          </div>
          <ol aria-label="Status pesanan" className={`${panel} grid gap-4 px-3 py-5`}>
            {[
              ['Pembayaran diterima', 'Pesanan masuk ke dapur'],
              [ready ? 'Diproses' : 'Sedang diproses', ready ? 'Dapur selesai menyiapkan' : 'Dapur sedang menyiapkan pesananmu'],
              ['Selesai', 'Siap diambil di kasir'],
            ].map(([title, description], index) => {
              const done = index === 0 || ready
              const current = ready ? index === 2 : index === 1
              return <li key={index} className="flex items-start gap-3" aria-current={current ? 'step' : undefined}>
                <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full ${done ? 'bg-success text-white' : current ? 'bg-wine text-white' : 'border border-muted'}`}>
                  {done ? <Icon kind="check" className="size-5" /> : current ? <span className="size-2 rounded-full bg-white" /> : null}
                </span>
                <span><strong className="block font-display text-lg leading-tight text-black">{title}</strong><span className="text-sm leading-snug text-muted">{description}</span></span>
              </li>
            })}
          </ol>
          {summary('status')}
          {reviewSent && <p role="status" className="rounded-[10px] bg-success px-3 py-2 text-sm font-bold text-white">Terima kasih! Ulasanmu sudah tersimpan.</p>}
        </div>
        {ready && <Footer>{doneButton}{!reviewSent && <Action outline onClick={() => setScreen('review')}>Ulasan & Rating (opsional)</Action>}</Footer>}
      </> : <>
        <form id="review-form" className={`${section} space-y-3`} onSubmit={sendReview}>
          {ticket()}
          <fieldset className="text-center">
            <legend className="w-full font-display text-2xl leading-tight font-bold text-black">Bagaimana Pesananmu?</legend>
            <div className="mx-auto mt-1 flex max-w-[320px] justify-between gap-0.5">
              {ratingCopy.map((label, index) => <label key={label} className="relative grid min-h-11 flex-1 cursor-pointer place-items-center rounded-md text-[clamp(31px,11vw,54px)] leading-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-wine">
                <input className="sr-only" type="radio" name="rating" aria-label={`${index + 1} bintang: ${label}`} checked={rating === index + 1} onChange={() => setRating(index + 1)} />
                <span aria-hidden="true" className={rating > index ? 'text-[#a66500]' : 'text-[#946a39]'}>{rating > index ? '★' : '☆'}</span>
              </label>)}
            </div>
            <p className="text-sm text-muted" aria-live="polite">{rating ? `${ratingCopy[rating - 1]} · ${rating}/5` : 'Rating opsional'}</p>
            {rating > 0 && <button type="button" onClick={() => setRating(0)} className="min-h-11 px-2 text-sm text-wine underline">Hapus rating</button>}
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-display text-[17px] font-bold text-black">Apa yang paling kamu suka?</legend>
            <div className="flex flex-wrap gap-x-2">
              {reviews.map((tag) => <button key={tag} type="button" aria-pressed={tags.includes(tag)} onClick={() => setTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag])} className="min-h-11 rounded-full px-0.5 text-sm">
                <span className={`rounded-full border border-sirangu px-3 py-1.5 ${tags.includes(tag) ? 'bg-sirangu text-white' : 'bg-[#f8e4d9] text-wine'}`}>{tag}</span>
              </button>)}
            </div>
          </fieldset>
          <label htmlFor="review" className="block font-display text-[17px] leading-tight font-bold text-black">Tuliskan ulasan atau saran (opsional)</label>
          <textarea id="review" value={review} onChange={(event) => setReview(event.target.value)} maxLength={600} className={`${field} min-h-[100px] resize-y text-base`} />
        </form>
        <Footer>
        <Action type="submit" form="review-form" disabled={busy || (!rating && !tags.length && !review.trim())}>
            Kirim ulasan
        </Action>
        <Action outline onClick={() => setScreen('status')}>
            Lewati
          </Action>
        </Footer>
      </>}
    </>}

    {showReviewPopup && (
      <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 px-5 py-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-success-title"
          className="w-full max-w-[340px] rounded-[18px] bg-white px-5 py-6 text-center shadow-xl"
        >
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-success text-white">
            <Icon kind="check" className="size-9" />
          </div>

          <h2 id="review-success-title" className="font-display text-xl font-bold text-black">
            Terima Kasih Atas Ulasanmu!
          </h2>

          <p className="mt-1 text-sm text-muted">Take away</p>

          <p className="mt-3 text-sm font-semibold text-black">
            Sirangu telah mendapatkan rating {rating}/5 ⭐
          </p>

          <p className="mt-1 text-xs leading-relaxed text-muted">
            Terima kasih, ulasanmu sangat berarti untuk meningkatkan kualitas layanan kami.
          </p>

          <div className="mt-4 rounded-lg bg-[#fbe8df] px-3 py-3">
            <div className="text-2xl tracking-wide text-[#a66500]">
              {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
            </div>

            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {tags.map((tag) => (
                <span key={tag} className="rounded-full border border-sirangu bg-white px-2 py-1 text-xs text-wine">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={newOrder}
            className="mt-5 min-h-11 w-full rounded-full bg-sirangu px-4 font-display font-bold text-white"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
        )}
  </main>
}