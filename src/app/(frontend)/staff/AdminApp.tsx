'use client'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { callSirangu } from '@/lib/sirangu-client'
import { Badge, field, Office, panel, primary, rupiah, Table } from './Office'

const views = { home: 'Beranda', users: 'Akun dan Hak Akses', employees: 'Kelola Pegawai', menus: 'Kelola Makanan dan Harga', materials: 'Kelola Bahan Baku', equipment: 'Kelola Peralatan', hpp: 'Kelola Data HPP' }
type View = keyof typeof views
type Row = { id: string; name: string; [key: string]: string | boolean | number | null | undefined }
type Data = { self: string; users: Row[]; menus: Row[]; materials: Row[]; equipment: Row[] }
type Spec = { key: string; label: string; type?: 'number' | 'check' | 'password' | 'textarea'; options?: string[]; initial?: string | number | boolean; optional?: boolean }
const name = { key: 'name', label: 'Nama' }
const active: Spec = { key: 'active', label: 'Aktif', type: 'check', initial: true }
const userFields: Spec[] = [name, { key: 'username', label: 'Username' }, { key: 'password', label: 'Password (minimal 12 karakter)', type: 'password' }, { key: 'address', label: 'Alamat', optional: true }, { key: 'phone', label: 'No. telepon', optional: true }]
const specs: Record<Exclude<View, 'home'>, Spec[]> = {
  users: [...userFields, { key: 'role', label: 'Hak akses', options: ['pegawai', 'admin', 'pemilik'] }, active],
  employees: [...userFields, active],
  menus: [name, { key: 'category', label: 'Kategori', options: ['Makanan', 'Minuman'] }, { key: 'price', label: 'Harga jual (Rp)', type: 'number' }, { key: 'description', label: 'Deskripsi', type: 'textarea', optional: true }, { key: 'available', label: 'Tersedia', type: 'check', initial: true }, active],
  materials: [name, { key: 'unit', label: 'Satuan' }, { key: 'minimum', label: 'Stok minimum', type: 'number', initial: 0 }, active],
  equipment: [name, { key: 'quantity', label: 'Jumlah' }, { key: 'condition', label: 'Kondisi' }],
  hpp: [{ key: 'cost', label: 'HPP per porsi (Rp)', type: 'number' }, { key: 'costNote', label: 'Catatan', optional: true }],
}

export function AdminApp({ name: adminName }: { name: string }) {
  const [tab, setTab] = useState<View>('home')
  const [data, setData] = useState<Data | null>(null)
  const [editing, setEditing] = useState<Row | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  async function load() { setData(await callSirangu<Data>('manage')) }
  useEffect(() => { load().catch((err) => setError(err.message)) }, [])
  function select(key: string) { setTab(key as View); setEditing(null); setError(''); setNotice('') }
  const rows = !data || tab === 'home' ? [] : tab === 'employees' ? data.users.filter((row) => row.role === 'pegawai') : tab === 'hpp' ? data.menus : data[tab]
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (tab === 'home' || busy) return
    const form = new FormData(event.currentTarget)
    const fields = Object.fromEntries(specs[tab].map(({ key, type }) => [key,
      (editing?.id === data?.self && key === 'active') ? true :
      (editing?.id === data?.self && key === 'role') ? editing?.role :
      type === 'check' ? form.get(key) === 'on' : type === 'number' ? Number(form.get(key)) : form.get(key),
    ]))
    if (tab === 'employees') fields.role = 'pegawai'
    setBusy(true); setError(''); setNotice('')
    try {
      await callSirangu('manage', 'POST', { kind: tab === 'employees' ? 'users' : tab, id: editing?.id ?? (tab === 'hpp' ? form.get('menu') : undefined), fields })
      await load(); setEditing(null); setRevision((n) => n + 1); setNotice('Perubahan tersimpan.')
    } catch (err) { setError((err as Error).message) }
    finally { setBusy(false) }
  }
  const columns = tab === 'users' || tab === 'employees' ? ['Nama', 'Username', 'Peran', 'Status'] : tab === 'menus' ? ['Menu', 'Kategori', 'Harga', 'Status'] : tab === 'materials' ? ['Bahan', 'Stok', 'Stok minimum', 'Status'] : tab === 'equipment' ? ['Peralatan', 'Jumlah', 'Kondisi'] : ['Menu', 'Harga jual', 'HPP per porsi', 'Margin']
  const cells = (row: Row) => {
    const status = (value: boolean, yes = 'Aktif', no = 'Nonaktif') => <Badge green={value}>{value ? yes : no}</Badge>
    const price = Number(row.price)
    const cost = row.cost == null ? null : Number(row.cost)
    return [row.name, ...(tab === 'users' || tab === 'employees' ? [row.username, row.role, status(!!row.active)] : tab === 'menus' ? [row.category, rupiah(price), row.active ? status(!!row.available, 'Tersedia', 'Habis') : status(false)] : tab === 'materials' ? [`${row.stock} ${row.unit}`, row.minimum, status(!!row.active)] : tab === 'equipment' ? [row.quantity, row.condition] : [rupiah(price), cost == null ? '—' : rupiah(cost), cost == null ? '—' : `${Math.round((price - cost) * 100 / price)}%`]),
      <button type="button" className="min-h-11 rounded-lg px-3 font-bold text-wine hover:bg-cream" aria-label={`Edit ${row.name}`} onClick={() => { setEditing(row); setRevision((n) => n + 1); setError(''); setNotice(''); requestAnimationFrame(() => document.getElementById('editor-title')?.focus()) }}>Edit</button>]
  }
  return <Office kind="admin" name={adminName} views={views} active={tab} select={select}>
    {error && <p role="alert" className="mb-3 rounded-lg bg-blush p-3 text-sm font-bold text-wine">{error} {!data && <button className="min-h-11 underline" onClick={() => load().then(() => setError('')).catch((err) => setError(err.message))}>Coba lagi</button>}</p>}
    {notice && <p role="status" className="mb-3 rounded-lg bg-[#d9efdb] p-3 text-sm font-bold text-[#205d23]">{notice}</p>}
    {!data && !error && <p role="status" className="text-sm text-muted">Memuat data Sirangu…</p>}
    {tab === 'home' && <><p className="mb-5 text-sm text-muted">Halo, {adminName}! Pilih data yang ingin dikelola.</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(Object.keys(specs) as Exclude<View, 'home'>[]).map((key) => {
      const count = !data ? '—' : key === 'employees' ? data.users.filter((user) => user.role === 'pegawai').length : key === 'hpp' ? data.menus.filter((row) => row.cost != null).length : data[key].length
      return <button key={key} onClick={() => select(key)} className={`${panel} min-h-28 p-4 text-left hover:border-sirangu`}><strong>{views[key]}</strong><p className="mt-3 text-sm font-bold text-wine">{count} data</p></button>
    })}</div></>}
    {tab !== 'home' && data && <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(290px,1fr)]">
      <Table titles={[...columns, 'Aksi']} rows={rows.map(cells)} />
      <form key={`${tab}-${revision}`} onSubmit={save} className={`${panel} grid gap-3 p-5`}>
        <h2 id="editor-title" tabIndex={-1} className="font-bold">{editing ? `Edit ${editing.name}` : tab === 'hpp' ? 'Isi HPP' : 'Tambah data'}</h2>
        {tab === 'hpp' && !editing && <label className="grid gap-1 text-sm font-semibold">Menu<select name="menu" className={field} required defaultValue=""><option value="">Pilih menu</option>{data.menus.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}
        {specs[tab].map(({ key, label, type, options, initial, optional }) => {
          const value = editing?.[key] ?? initial ?? ''
          const own = editing?.id === data.self
          const required = !optional && !(type === 'password' && editing)
          if (type === 'check') return <label key={key} className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input name={key} type="checkbox" disabled={own} className="size-5 accent-sirangu" defaultChecked={Boolean(value)} />{label}</label>
          return <label key={key} className="grid gap-1 text-sm font-semibold">{label}
            {options ? <select name={key} className={field} disabled={own && key === 'role'} defaultValue={String(value || options[0])}>{options.map((option) => <option key={option}>{option}</option>)}</select> :
              type === 'textarea' ? <textarea name={key} className={field} maxLength={500} defaultValue={String(value)} /> :
                <input name={key} className={field} type={type || 'text'} min={type === 'number' ? key === 'price' ? 1 : 0 : undefined} step={key === 'minimum' ? 'any' : undefined} required={required} minLength={type === 'password' ? 12 : undefined} maxLength={type === 'password' ? 256 : 160} defaultValue={type === 'password' ? '' : String(value)} autoComplete={type === 'password' ? 'new-password' : undefined} />}
          </label>
        })}
        <button className={primary} type="submit" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        {editing && <button className="min-h-11 text-sm font-bold text-wine" type="button" onClick={() => { setEditing(null); setRevision((n) => n + 1) }}>Batal edit</button>}
      </form>
    </div>}
  </Office>
}
