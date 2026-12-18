'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MessageSquareText, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await createClient().auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) {
      setError('No pude entrar con esos datos. Usa el mismo correo y contraseña que en wacrm.')
      return
    }
    const next = new URLSearchParams(window.location.search).get('next')
    router.replace(next && next.startsWith('/') && !next.startsWith('//') ? next : '/hoy')
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-panel p-6">
      <div className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-xl bg-brand text-white">
          <MessageSquareText className="size-6" />
        </div>
        <div>
          <h1 className="text-lg font-semibold">Entrar a wacrm</h1>
          <p className="text-[13px] text-mute">Con tu misma cuenta de wacrm</p>
        </div>
      </div>
      <label className="block space-y-1.5">
        <span className="text-[13px] text-ink-2">Correo</span>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-line bg-base px-3 py-2.5 text-sm outline-none focus:border-brand"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-[13px] text-ink-2">Contraseña</span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-line bg-base px-3 py-2.5 text-sm outline-none focus:border-brand"
        />
      </label>
      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      <button
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : null}
        Entrar
      </button>
    </form>
  )
}

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <LoginForm />
    </main>
  )
}
