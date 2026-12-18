'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Loader2, Plus, X } from 'lucide-react'
import { createDeal, searchContacts } from '@/app/(app)/pipeline/actions'
import type { Stage } from '@/lib/data'

type C = { id: string; name: string | null; phone: string }

export function NewDeal({ pipelineId, stages }: { pipelineId: string; stages: Stage[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [value, setValue] = useState('')
  const [stageId, setStageId] = useState(stages[0]?.id ?? '')
  const [closeDate, setCloseDate] = useState('')
  const [q, setQ] = useState('')
  const [results, setResults] = useState<C[]>([])
  const [contact, setContact] = useState<C | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (contact || q.trim().length < 2) return setResults([])
    const t = setTimeout(() => searchContacts(q).then(setResults), 250)
    return () => clearTimeout(t)
  }, [q, contact])

  function reset() {
    setTitle(''); setValue(''); setCloseDate(''); setQ(''); setContact(null); setError(null); setStageId(stages[0]?.id ?? '')
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!contact) return setError('Elige un contacto.')
    setBusy(true)
    const res = await createDeal({ pipelineId, stageId, contactId: contact.id, title, value: Number(value), closeDate })
    setBusy(false)
    if (!res.ok) return setError(res.error)
    reset()
    setOpen(false)
    router.refresh()
  }

  const input = 'w-full rounded-xl border border-line bg-base px-3 py-2.5 text-sm outline-none focus:border-brand'

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-white">
        <Plus className="size-4" /> Negocio
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-end md:place-items-center" role="dialog" aria-modal="true" aria-label="Nuevo negocio">
          <button className="absolute inset-0 bg-black/50" aria-label="Cerrar" onClick={() => setOpen(false)} />
          <form onSubmit={save} className="safe-bottom relative w-full max-w-md space-y-3 rounded-t-2xl border border-line bg-panel p-5 md:rounded-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Nuevo negocio</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1 text-mute hover:bg-panel-2" aria-label="Cerrar">
                <X className="size-5" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[13px] text-ink-2">Contacto</span>
              {contact ? (
                <div className="flex items-center justify-between rounded-xl bg-panel-2 px-3 py-2.5 text-sm">
                  <span>{contact.name || contact.phone} <span className="text-mute">· {contact.phone}</span></span>
                  <button type="button" onClick={() => { setContact(null); setQ('') }} className="text-xs text-brand-2">Cambiar</button>
                </div>
              ) : (
                <>
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca por nombre o teléfono" className={input} />
                  {results.length ? (
                    <ul className="max-h-44 overflow-y-auto rounded-xl border border-line bg-base">
                      {results.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => { setContact(c); if (!title) setTitle(c.name || c.phone) }}
                            className="w-full px-3 py-2 text-left text-sm hover:bg-panel-2"
                          >
                            {c.name || c.phone} <span className="text-mute">· {c.phone}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </>
              )}
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] text-ink-2">Nombre del negocio</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className={input} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[13px] text-ink-2">Valor</span>
                <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" placeholder="0" className={input} />
              </label>
              <label className="block space-y-1">
                <span className="text-[13px] text-ink-2">Cierre esperado</span>
                <input type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} className={input} />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[13px] text-ink-2">Etapa</span>
              <select value={stageId} onChange={(e) => setStageId(e.target.value)} className={input}>
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            {error ? <p className="text-[13px] text-danger">{error}</p> : null}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              Guardar negocio
            </button>
          </form>
        </div>
      ) : null}
    </>
  )
}
