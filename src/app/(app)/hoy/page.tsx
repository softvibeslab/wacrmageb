import Link from 'next/link'
import { ArrowRight, CalendarClock, MessageCircle, RadioTower, Sparkles } from 'lucide-react'
import { requireUser } from '@/lib/supabase/server'
import { getChannel, getPipeline, listConversations } from '@/lib/data'
import { Avatar, Card, CardTitle, Empty, Page, PageHeader, Pill } from '@/components/ui/page'
import { displayName, money, timeShort } from '@/lib/utils'

export const metadata = { title: 'Hoy' }
export const dynamic = 'force-dynamic'

export default async function HoyPage() {
  const { supabase } = await requireUser()
  const [convs, { stages, deals }, channel] = await Promise.all([
    listConversations(supabase, 300),
    getPipeline(supabase),
    getChannel(supabase),
  ])

  const waiting = convs.filter(
    (c) =>
      c.status !== 'closed' &&
      c.last_inbound_at &&
      c.last_message_at &&
      new Date(c.last_inbound_at).getTime() >= new Date(c.last_message_at).getTime() - 1000
  )
  const unread = convs.reduce((n, c) => n + (c.status !== 'closed' ? c.unread_count ?? 0 : 0), 0)
  const openDeals = deals.filter((d) => (d.status ?? 'open') === 'open')
  const pipelineValue = openDeals.reduce((n, d) => n + Number(d.value || 0), 0)
  const today = new Date().toISOString().slice(0, 10)
  const soon = openDeals
    .filter((d) => d.expected_close_date)
    .sort((a, b) => a.expected_close_date!.localeCompare(b.expected_close_date!))
    .slice(0, 5)

  const hour = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Cancun', hour: 'numeric', hour12: false }))
  const hello = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <Page>
      <PageHeader title={hello} subtitle="Lo que pide tu atención hoy" />
      <div className="mx-auto grid max-w-6xl gap-4 p-4 md:grid-cols-3 md:p-6">
        <Stat label="Esperan respuesta" value={waiting.length} href="/chats?f=esperan" tone={waiting.length ? 'warn' : 'good'} />
        <Stat label="Mensajes sin leer" value={unread} href="/chats?f=sin-leer" />
        <Stat label="En el pipeline" value={money(pipelineValue, openDeals[0]?.currency ?? 'MXN')} sub={`${openDeals.length} negocios abiertos`} href="/pipeline" />

        <Card className="md:col-span-2">
          <CardTitle right={<Link href="/chats" className="text-[13px] text-brand-2 hover:underline">Ver chats</Link>}>
            Esperan tu respuesta
          </CardTitle>
          {waiting.length === 0 ? (
            <Empty icon={<MessageCircle className="size-6" />} title="Nadie espera respuesta" text="Cuando un cliente te escriba y no le hayas contestado, aparece aquí." />
          ) : (
            <ul className="divide-y divide-line">
              {waiting.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link href={`/chats/${c.id}`} className="flex items-center gap-3 py-2.5 hover:opacity-90">
                    <Avatar name={displayName(c.contact)} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{displayName(c.contact)}</span>
                        <span className="shrink-0 text-xs text-mute-2">{timeShort(c.last_message_at)}</span>
                      </div>
                      <p className="truncate text-[13px] text-mute">{c.last_message_text || 'Mensaje'}</p>
                    </div>
                    <ArrowRight className="size-4 text-mute-2" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle>Próximos pasos</CardTitle>
          <ul className="space-y-2.5 text-sm">
            {soon.length === 0 ? (
              <li className="text-mute">Sin fechas de cierre en tus negocios.</li>
            ) : (
              soon.map((d) => (
                <li key={d.id} className="flex items-start gap-2.5">
                  <CalendarClock className={`mt-0.5 size-4 shrink-0 ${d.expected_close_date! < today ? 'text-danger' : 'text-brand-2'}`} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{d.title}</p>
                    <p className="text-[13px] text-mute">
                      {d.expected_close_date! < today ? 'Fecha pasada: ' : 'Cierra el '}
                      {new Date(d.expected_close_date! + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                      {d.contact ? ` · ${displayName(d.contact)}` : ''}
                    </p>
                  </div>
                </li>
              ))
            )}
          </ul>
        </Card>

        <Card className="md:col-span-2">
          <CardTitle right={<Link href="/pipeline" className="text-[13px] text-brand-2 hover:underline">Abrir pipeline</Link>}>
            Cómo va el pipeline
          </CardTitle>
          {stages.length === 0 ? (
            <p className="text-sm text-mute">Todavía no tienes embudo. <Link href="/pipeline" className="text-brand-2 underline">Elige uno en Pipeline</Link>.</p>
          ) : (
            <div className="space-y-2">
              {stages.map((s) => {
                const inStage = openDeals.filter((d) => d.stage_id === s.id)
                const max = Math.max(1, ...stages.map((st) => openDeals.filter((d) => d.stage_id === st.id).length))
                return (
                  <div key={s.id} className="flex items-center gap-3 text-sm">
                    <span className="w-36 shrink-0 truncate text-ink-2">{s.name}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-panel-2">
                      <div className="h-full rounded-full" style={{ width: `${(inStage.length / max) * 100}%`, background: s.color }} />
                    </div>
                    <span className="w-6 text-right tabular-nums text-mute">{inStage.length}</span>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle>Tu canal</CardTitle>
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-panel-2"><RadioTower className="size-5 text-brand-2" /></div>
            <div>
              <p className="font-medium">WhatsApp</p>
              {channel?.status === 'connected' ? <Pill tone="good">Conectado</Pill> : <Pill tone="bad">Sin conectar</Pill>}
            </div>
          </div>
          <Link href="/agente" className="mt-4 flex items-center gap-2 rounded-xl bg-brand-bg px-3 py-2.5 text-sm font-medium text-brand-3">
            <Sparkles className="size-4" /> Pídele al agente el resumen del día
          </Link>
        </Card>
      </div>
    </Page>
  )
}

function Stat({ label, value, sub, href, tone }: { label: string; value: React.ReactNode; sub?: string; href: string; tone?: 'warn' | 'good' }) {
  return (
    <Link href={href} className="rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-[#4a4a4a]">
      <p className="text-[13px] text-mute">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone === 'warn' ? 'text-warn' : ''}`}>{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-mute-2">{sub}</p> : null}
    </Link>
  )
}
