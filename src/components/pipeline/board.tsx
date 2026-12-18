'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { CalendarClock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { displayName, money } from '@/lib/utils'
import type { Deal, Stage } from '@/lib/data'

export function Board({ stages, deals: initial }: { stages: Stage[]; deals: Deal[] }) {
  const router = useRouter()
  const [deals, setDeals] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [, start] = useTransition()

  async function move(dealId: string, stageId: string) {
    const prev = deals
    setDeals((d) => d.map((x) => (x.id === dealId ? { ...x, stage_id: stageId } : x)))
    setError(null)
    const { error } = await createClient().from('deals').update({ stage_id: stageId }).eq('id', dealId)
    if (error) {
      setDeals(prev)
      setError('No se pudo mover el negocio. Revisa tus permisos en wacrm.')
      return
    }
    start(() => router.refresh())
  }

  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="flex-1 overflow-x-auto overflow-y-hidden">
      {error ? <p className="px-6 pt-3 text-[13px] text-danger">{error}</p> : null}
      <div className="flex h-full snap-x snap-mandatory gap-3 p-4 md:p-6">
        {stages.map((s) => {
          const items = deals.filter((d) => d.stage_id === s.id)
          const total = items.reduce((n, d) => n + Number(d.value || 0), 0)
          return (
            <section key={s.id} className="flex h-full w-[82vw] shrink-0 snap-start flex-col rounded-2xl border border-line bg-panel sm:w-[280px]">
              <header className="border-b border-line p-3">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: s.color }} />
                  <h2 className="truncate text-sm font-semibold">{s.name}</h2>
                  <span className="ml-auto rounded-full bg-panel-2 px-2 text-xs text-mute">{items.length}</span>
                </div>
                <p className="mt-1 text-xs text-mute">{money(total, items[0]?.currency ?? 'MXN')}</p>
              </header>
              <ul className="flex-1 space-y-2 overflow-y-auto p-2.5">
                {items.map((d) => (
                  <li key={d.id} className="rounded-xl bg-panel-2 p-3">
                    <p className="text-sm font-medium">{d.title}</p>
                    <p className="mt-0.5 text-xs text-mute">{d.contact ? displayName(d.contact) : 'Sin contacto'}</p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink-2">{money(d.value, d.currency ?? 'MXN')}</span>
                      {d.expected_close_date ? (
                        <span className={`flex items-center gap-1 ${d.expected_close_date < today ? 'text-danger' : 'text-mute'}`}>
                          <CalendarClock className="size-3.5" />
                          {new Date(d.expected_close_date + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                        </span>
                      ) : null}
                    </div>
                    <label className="mt-2.5 block">
                      <span className="sr-only">Mover de etapa</span>
                      <select
                        value={d.stage_id}
                        onChange={(e) => move(d.id, e.target.value)}
                        className="w-full rounded-lg border border-line bg-base px-2 py-1.5 text-xs text-ink-2 outline-none"
                      >
                        {stages.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.id === d.stage_id ? `En: ${st.name}` : `Mover a ${st.name}`}
                          </option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))}
                {items.length === 0 ? <li className="px-2 py-6 text-center text-xs text-mute-2">Sin negocios</li> : null}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
