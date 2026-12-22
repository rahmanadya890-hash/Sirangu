'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import StaffLogin, { BrandImage, staffLabels, useStaffLogout } from '@/lib/StaffLogin'

export const panel = 'rounded-lg border border-[#ebdacb] bg-white shadow-xs'
export const field = 'min-h-11 w-full rounded-lg border border-[#dac9bb] bg-white px-3 py-2 text-sm'
export const primary = 'min-h-11 rounded-full bg-sirangu px-5 py-2 text-sm font-bold text-white disabled:opacity-70'
export const numberFormat = new Intl.NumberFormat('id-ID')
export const rupiah = (amount: number) => `Rp${numberFormat.format(Math.round(amount))}`

export function Table({ titles, rows }: { titles: string[]; rows: ReactNode[][] }) {
  return <div className={`${panel} overflow-x-auto`}>
    <table className="w-full border-collapse text-left text-sm">
      <thead className="bg-[#f4d7c3] text-[#4a251a]"><tr>{titles.map((title) => <th key={title} scope="col" className="px-4 py-3 whitespace-nowrap">{title}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map((row, index) => <tr key={index} className="border-t border-[#f1e7df] even:bg-[#fdfaf7]">{row.map((cell, i) => <td className="px-4 py-2 align-middle" key={i}>{cell}</td>)}</tr>) : <tr><td colSpan={titles.length} className="p-5 text-muted">Belum ada data.</td></tr>}</tbody>
    </table>
  </div>
}

export function Badge({ children, green = true }: { children: ReactNode; green?: boolean }) {
  return <span className={`inline-block rounded px-2 py-1 text-xs font-bold whitespace-nowrap ${green ? 'bg-[#d9efdb] text-[#235428]' : 'bg-[#f9e4cb] text-[#773416]'}`}>{children}</span>
}

export function Office({ kind, name, views, active, select, children }: { kind: 'admin' | 'pemilik'; name: string; views: Record<string, string>; active: string; select: (key: string) => void; children: ReactNode }) {
  const session = useStaffLogout()
  const menu = useRef<HTMLDialogElement>(null)
  const userBox = useRef<HTMLDetailsElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [navigated, setNavigated] = useState(false)
  useEffect(() => { if (navigated) title.current?.focus() }, [active, navigated])
  const navigate = (key: string) => { menu.current?.close(); setNavigated(true); select(key) }
  if (session.signedOut) return <StaffLogin role={kind} signedOut />
  return <div className="min-h-dvh bg-cream text-[#292019]">
    <header className="border-b border-[#eedfd1] bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-7">
        <div className="flex items-center gap-2">
          {kind === 'admin' && <button className="grid size-11 place-items-center rounded-lg border border-[#efdfd4]" aria-label="Buka menu admin" onClick={() => menu.current?.showModal()}><span aria-hidden>☰</span></button>}
          <BrandImage size={44} /><div className="font-bold leading-tight text-sirangu">Sirangu<small className="block text-xs text-muted">{staffLabels[kind]}</small></div>
        </div>
        {kind === 'pemilik' && <nav aria-label="Laporan Pemilik" className="order-last flex w-full flex-wrap gap-1 md:order-none md:w-auto">{Object.entries(views).map(([key, label]) => <button key={key} onClick={() => navigate(key)} aria-current={active === key ? 'page' : undefined} className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${active === key ? 'bg-[#f6dfce] text-wine' : 'text-[#483a35] hover:bg-cream'}`}>{label}</button>)}</nav>}
        <details ref={userBox} className="relative">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-sm font-bold" onKeyDown={(event) => { if (event.key === 'Escape') { userBox.current?.removeAttribute('open'); event.currentTarget.focus() } }}><span className="max-w-32 truncate">{name}</span><span aria-hidden>⌄</span></summary>
          <div className={`${panel} absolute right-0 z-10 mt-1 min-w-32`} onKeyDown={(event) => { if (event.key === 'Escape') { userBox.current?.removeAttribute('open'); userBox.current?.querySelector('summary')?.focus() } }}><button className="min-h-11 w-full px-4 text-left text-sm font-bold text-wine" onClick={session.logout} disabled={session.busy}>{session.busy ? 'Keluar…' : 'Keluar'}</button></div>
        </details>
      </div>
    </header>
    {kind === 'admin' && <dialog ref={menu} aria-label="Navigasi Admin" className="m-0 h-dvh max-h-none w-64 max-w-[88vw] border-r border-[#e7d7ca] bg-white p-4 backdrop:bg-black/45" onClick={(event) => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX > rect.right) menu.current?.close() } }}>
      <div className="mb-3 flex items-center justify-between gap-2"><BrandImage size={46} /><strong className="mr-auto text-wine">Sirangu</strong><button aria-label="Tutup menu" className="size-11 rounded-lg border border-[#ebdacb]" onClick={() => menu.current?.close()}>×</button></div>
      <nav className="grid gap-1">{Object.entries(views).map(([key, label]) => <button key={key} aria-current={active === key ? 'page' : undefined} onClick={() => navigate(key)} className={`min-h-11 rounded-lg px-3 text-left text-sm font-bold ${active === key ? 'bg-[#f6dfce] text-wine' : 'hover:bg-cream'}`}>{label}</button>)}</nav>
    </dialog>}
    <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7">
      {session.message && <p role="alert" className="mb-3 text-sm font-semibold text-wine">{session.message}</p>}
      <h1 ref={title} tabIndex={-1} className="mb-2 text-xl font-bold">{views[active]}</h1>
      {children}
    </main>
  </div>
}
