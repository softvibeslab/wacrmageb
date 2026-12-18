import { ExternalLink, RadioTower } from 'lucide-react'
import { requireUser } from '@/lib/supabase/server'
import { getChannel } from '@/lib/data'
import { Card, CardTitle, Page, PageHeader, Pill } from '@/components/ui/page'

export const metadata = { title: 'Canales' }
export const dynamic = 'force-dynamic'

const TZ = 'America/Cancun'
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('es-MX', { timeZone: TZ, dateStyle: 'medium' }) : '—')

export default async function CanalesPage() {
  const { supabase } = await requireUser()
  const ch = await getChannel(supabase)
  const wacrm = process.env.WACRM_URL ?? 'https://wacrm.softvibes.cloud'

  return (
    <Page>
      <PageHeader title="Canales" subtitle="Por dónde te escriben tus clientes" />
      <div className="mx-auto grid max-w-4xl gap-4 p-4 md:grid-cols-2 md:p-6">
        <Card>
          <CardTitle right={ch?.status === 'connected' ? <Pill tone="good">Conectado</Pill> : <Pill tone="bad">Sin conectar</Pill>}>
            <span className="flex items-center gap-2"><RadioTower className="size-4 text-brand-2" /> WhatsApp Business</span>
          </CardTitle>
          {ch ? (
            <dl className="grid grid-cols-2 gap-y-2 text-[13px]">
              <dt className="text-mute">ID del número</dt>
              <dd className="truncate text-right">{ch.phone_number_id}</dd>
              <dt className="text-mute">Cuenta (WABA)</dt>
              <dd className="truncate text-right">{ch.waba_id ?? '—'}</dd>
              <dt className="text-mute">Conectado desde</dt>
              <dd className="text-right">{when(ch.connected_at)}</dd>
              <dt className="text-mute">Webhook suscrito</dt>
              <dd className="text-right">{ch.subscribed_apps_at ? 'Sí' : 'No'}</dd>
            </dl>
          ) : (
            <p className="text-sm text-mute">Todavía no hay un número conectado.</p>
          )}
          {ch?.last_registration_error ? (
            <p className="mt-3 rounded-xl bg-[#4a3d22] p-2.5 text-xs text-[#f1cf85]">Meta avisó al registrar: {ch.last_registration_error}</p>
          ) : null}
          <a href={`${wacrm}/settings`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-brand-2 hover:underline">
            Cambiar la conexión en wacrm completa <ExternalLink className="size-3.5" />
          </a>
        </Card>
        <Card className="border-dashed">
          <CardTitle>Más canales</CardTitle>
          <p className="text-sm text-mute">Aquí se sumarán otros canales (Instagram, correo) cuando wacrm los tenga. El menú ya tiene su lugar.</p>
        </Card>
      </div>
    </Page>
  )
}
