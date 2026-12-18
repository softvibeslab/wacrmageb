import { Bot, ExternalLink, KeyRound, Webhook } from 'lucide-react'
import { requireUser } from '@/lib/supabase/server'
import { Card, CardTitle, Page, PageHeader, Pill } from '@/components/ui/page'

export const metadata = { title: 'Integrar' }
export const dynamic = 'force-dynamic'

export default async function IntegrarPage() {
  const { supabase } = await requireUser()
  const [{ data: hooks }, { data: keys }] = await Promise.all([
    supabase.from('webhook_endpoints').select('id,url,events,is_active,failure_count,last_delivery_at'),
    supabase.from('api_keys').select('id,name,key_prefix,scopes,last_used_at,revoked_at').is('revoked_at', null),
  ])
  const wacrm = process.env.WACRM_URL ?? 'https://wacrm.softvibes.cloud'
  const hermesOn = Boolean(process.env.HERMES_API_URL)

  return (
    <Page>
      <PageHeader title="Integrar" subtitle="Lo que conecta wacrm con tus otras herramientas" />
      <div className="mx-auto grid max-w-4xl gap-4 p-4 md:grid-cols-2 md:p-6">
        <Card>
          <CardTitle right={hermesOn ? <Pill tone="good">Configurado</Pill> : <Pill tone="warn">Pendiente</Pill>}>
            <span className="flex items-center gap-2"><Bot className="size-4 text-brand-2" /> Agente Hermes</span>
          </CardTitle>
          <p className="text-sm text-mute">Responde en Agente y sugiere respuestas en Chats. Solo lee: no manda mensajes ni cambia datos.</p>
        </Card>
        <Card>
          <CardTitle right={<Pill>{(hooks ?? []).length}</Pill>}>
            <span className="flex items-center gap-2"><Webhook className="size-4 text-brand-2" /> Webhooks</span>
          </CardTitle>
          {(hooks ?? []).length === 0 ? (
            <p className="text-sm text-mute">Ninguno todavía.</p>
          ) : (
            <ul className="space-y-2 text-[13px]">
              {(hooks ?? []).map((h: { id: string; url: string; is_active: boolean; failure_count: number }) => (
                <li key={h.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{new URL(h.url).host}</span>
                  {h.is_active ? (h.failure_count > 0 ? <Pill tone="warn">{h.failure_count} fallos</Pill> : <Pill tone="good">Activo</Pill>) : <Pill>Pausado</Pill>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle right={<Pill>{(keys ?? []).length}</Pill>}>
            <span className="flex items-center gap-2"><KeyRound className="size-4 text-brand-2" /> Llaves de API</span>
          </CardTitle>
          {(keys ?? []).length === 0 ? (
            <p className="text-sm text-mute">Ninguna activa.</p>
          ) : (
            <ul className="space-y-2 text-[13px]">
              {(keys ?? []).map((k: { id: string; name: string; key_prefix: string }) => (
                <li key={k.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{k.name}</span>
                  <code className="text-xs text-mute">{k.key_prefix}…</code>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="border-dashed">
          <CardTitle>Agregar o cambiar</CardTitle>
          <p className="mb-3 text-sm text-mute">Las llaves y webhooks se crean en wacrm completa, donde se guardan cifrados.</p>
          <a href={`${wacrm}/settings`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] text-brand-2 hover:underline">
            Abrir ajustes de wacrm <ExternalLink className="size-3.5" />
          </a>
        </Card>
      </div>
    </Page>
  )
}
