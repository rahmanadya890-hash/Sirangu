
'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { callSirangu } from './sirangu-client'

export const staffLabels = { pegawai: 'Pegawai', admin: 'Admin', pemilik: 'Pemilik' }
const descriptions = { pegawai: 'Mengelola Pesanan dan stok', admin: 'Kelola data pegawai, menu, bahan, dan peralatan.', pemilik: 'Lihat laporan dan perkiraan usaha.' }
type Role = keyof typeof staffLabels

export function BrandImage({ size = 56 }: { size?: number }) {
  const [failed, setFailed] = useState(false)
  return failed ? <span className="rounded-full bg-[#f3e3d0] px-2 py-2 text-sm font-bold text-wine">Sirangu</span> : <Image src="/images/logo%20sirangu.jpeg" alt="Sirangu" width={size} height={size} className="shrink-0 rounded-full object-cover" onError={() => setFailed(true)} />
}

export function useStaffLogout() {
  const [message, setMessage] = useState('')
  const [signedOut, setSignedOut] = useState(false)
  const [busy, setBusy] = useState(false)

  async function logout() {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await callSirangu('session', 'DELETE')
      setSignedOut(true)
    } catch (err) {
      setMessage((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return { logout, signedOut, message, busy }
}

export default function StaffLogin({ role, signedOut = false }: { role: Role; signedOut?: boolean }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')

    try {
      await callSirangu('session', 'POST', {
        role,
        username: form.get('username'),
        password: form.get('password'),
      })
      router.refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const input = `mt-1.5 min-h-12 w-full rounded-[15px] border px-4 py-2 text-base font-normal placeholder:text-[#746c70] ${error ? 'border-sirangu' : 'border-[#e4d1c1]'}`

  return (
    <main className={`grid min-h-dvh place-items-center px-4 py-8 ${role === 'pegawai' ? 'bg-[#fff8f0]' : 'bg-cream'}`}>
      <section className={`w-full rounded-[28px] bg-white px-6 pt-6 pb-8 sm:px-10 ${role === 'pegawai' ? 'max-w-[588px]' : 'max-w-[495px]'}`}>
        <div className="flex justify-center">
          <BrandImage size={94} />
        </div>

        {signedOut && (
          <p role="status" className="mt-4 rounded-[13px] bg-[#d8efdb] px-4 py-3 text-sm font-bold text-[#205d23]">
            ✓　Kamu sudah keluar dari akun.
          </p>
        )}

        <h1 className="mt-2 text-center text-2xl font-bold text-black">
          Masuk {staffLabels[role]}
        </h1>

        <p className="mt-0.5 text-center text-base text-muted">
          {descriptions[role]}
        </p>

        <form
          className="mt-7 grid gap-4"
          onSubmit={submit}
          onChange={() => {
            if (error) setError('')
          }}
        >
          <label className="block font-bold text-black">
            Username
            <input
              name="username"
              placeholder="Username"
              autoComplete="username"
              className={input}
              required
              maxLength={100}
              aria-invalid={!!error}
            />
          </label>

          <label className="block font-bold text-black">
            Password
            <div className="relative mt-1.5">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                autoComplete="current-password"
                className={`${input} pr-14`}
                required
                maxLength={256}
                aria-invalid={!!error}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#746c70] hover:text-black"
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPassword ? (
                  <EyeOff size={20} strokeWidth={1.8} />
                ) : (
                  <Eye size={20} strokeWidth={1.8} />
                )}
              </button>
            </div>
          </label>

          {error && (
            <p role="alert" className="rounded-[10px] bg-[#fae1d6] px-4 py-2 text-center text-sm font-bold text-wine">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className={`mt-2 min-h-12 bg-sirangu px-4 py-2 text-lg font-bold text-white disabled:opacity-70 ${role === 'pegawai' ? 'rounded-[16px]' : 'rounded-full'}`}
          >
            {busy ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>
      </section>
    </main>
  )
}
