'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Loader2, Workflow, Zap } from 'lucide-react'
import { FLOW_TEMPLATES, type FlowTemplate } from '@/lib/templates'
import { cn } from '@/lib/utils'

type Auto = { id: string; name: string; description: string | null; is_active: boolean; execution_count: number }

function Toggle({ auto }: { auto: Auto }) {
  const router = useRouter()
  const [on, setOn] = useState(auto.is_active)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function flip() {
    setBusy(true); setError(null)
    const res = await fetch(`/api/flows/${auto.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ is_active: !on }),
    })
    const j = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return setError(j.error || 'No se pudo cambiar.')
    setOn(!on)
    router.refresh()
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        role="switch"
        aria-checked={on}
        aria-label={on ? `Apagar ${auto.name}` : `Prender ${auto.name}`}
        onClick={flip}
        disabled={busy}
        className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60', on ? 'bg-brand' : 'bg-[#4a4a4a]')}
      >
        <span className={cn('absolute top-0.5 size-5 rounded-full bg-white transition-all', on ? 'left-[22px]' : 'left-0.5')} />
      </button>
      {error ? <span className="max-w-[220px] text-right text-[11px] text-danger">{error}</span> : null}
    </div>
  )
}

export function FlowStudio({ automations, pipelines }: { automations: Auto[]; pipelines: { id: string; name: string }[] }) {
  const router = useRouter()
  const [tpl, setTpl] = useState<FlowTemplate | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function open(t: FlowTemplate) {
    setTpl(t)
    setError(null)
    setValues(Object.fromEntries(t.fields.map((f) => [f.key, f.type === 'pipeline' ? pipelines[0]?.id ?? '' : f.default])))
  }

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!tpl) return
    setBusy(true); setError(null)
    const res = await fetch('/api/flows', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ templateId: tpl.id, values }),
    })
    const j = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return setError(j.error || 'No se pudo crear el flujo.')
    setTpl(null)
    router.refresh()
  }

  const box = 'w-full rounded-xl border border-line bg-base px-3 py-2.5 text-sm outline-none focus:border-brand'

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      {tpl ? (
        <form onSubmit={create} className="space-y-4 rounded-2xl border border-line bg-panel p-4 md:p-5">
          <button type="button" onClick={() => setTpl(null)} className="flex items-center gap-1.5 text-sm text-mute hover:text-ink">
            <ArrowLeft className="size-4" /> Plantillas
          </button>
          <div>
            <h2 className="text-lg font-semibold">{tpl.name}</h2>
            <p className="text-sm text-mute">{tpl.description}</p>
          </div>
          {tpl.fields.map((f) => (
            <label key={f.key} className="block space-y-1">
              <span className="text-[13px] text-ink-2">{f.label}</span>
              {f.type === 'textarea' ? (
                <textarea rows={3} value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={box} />
              ) : f.type === 'pipeline' ? (
                pipelines.length ? (
                  <select value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={box}>
                    {pipelines.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                ) : (
                  <p className="text-sm text-mute">
                    Primero crea un embudo en <Link href="/pipeline" className="text-brand-2 underline">Pipeline</Link>.
                  </p>
                )
              ) : (
                <input value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className={box} />
              )}
            </label>
          ))}
          <p className="text-xs text-mute">Se guarda apagado. Lo prendes con el interruptor cuando quieras que empiece a contestar.</p>
          {error ? <p className="text-[13px] text-danger">{error}</p> : null}
          <button
            disabled={busy || (tpl.fields.some((f) => f.type === 'pipeline') && !pipelines.length)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            Crear flujo
          </button>
        </form>
      ) : (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ink-2">Elige una plantilla</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {FLOW_TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => open(t)}
                className="flex items-start gap-3 rounded-2xl border border-line bg-panel p-4 text-left transition-colors hover:border-brand/60"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-bg text-brand-2"><Zap className="size-5" /></span>
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="mt-0.5 block text-sm text-mute">{t.description}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-panel p-4">
        <h2 className="mb-3 text-sm font-semibold">Tus flujos</h2>
        {automations.length === 0 ? (
          <div className="flex items-center gap-3 text-sm text-mute">
            <Workflow className="size-5" /> Todavía no tienes flujos. Elige una plantilla arriba.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {automations.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.name}</p>
                  <p className="truncate text-xs text-mute">
                    {a.description || 'Sin descripción'}
                    {a.execution_count ? ` · se ha usado ${a.execution_count} veces` : ''}
                  </p>
                </div>
                <Toggle auto={a} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
