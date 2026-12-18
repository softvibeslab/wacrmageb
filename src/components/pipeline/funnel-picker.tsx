'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { FUNNEL_TEMPLATES } from '@/lib/templates'
import { createFunnel } from '@/app/(app)/pipeline/actions'

export function FunnelPicker() {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function use(id: string) {
    setBusy(id)
    setError(null)
    const res = await createFunnel(id)
    setBusy(null)
    if (!res.ok) return setError(res.error)
    router.push(`/pipeline?p=${res.id}`)
    router.refresh()
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-4 p-4 md:grid-cols-3 md:p-6">
      {error ? <p className="text-sm text-danger md:col-span-3">{error}</p> : null}
      {FUNNEL_TEMPLATES.map((t) => (
        <section key={t.id} className="flex flex-col rounded-2xl border border-line bg-panel p-4">
          <h2 className="font-semibold">{t.name}</h2>
          <p className="mt-1 text-sm text-mute">{t.description}</p>
          <ol className="my-4 flex-1 space-y-1.5">
            {t.stages.map((s, i) => (
              <li key={s.name} className="flex items-center gap-2 text-sm text-ink-2">
                <span className="grid size-5 place-items-center rounded-full text-[10px] font-semibold text-white" style={{ background: s.color }}>
                  {i + 1}
                </span>
                {s.name}
              </li>
            ))}
          </ol>
          <button
            onClick={() => use(t.id)}
            disabled={busy !== null}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy === t.id ? <Loader2 className="size-4 animate-spin" /> : null}
            Usar este embudo
          </button>
        </section>
      ))}
    </div>
  )
}
