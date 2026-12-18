import { requireUser } from '@/lib/supabase/server'
import { Card, CardTitle, Page, PageHeader, Pill } from '@/components/ui/page'
import { CampaignStudio } from '@/components/campaigns/campaign-studio'
import { AutoRefresh } from '@/components/auto-refresh'

export const metadata = { title: 'Campañas' }
export const dynamic = 'force-dynamic'

const TZ = 'America/Cancun'

export default async function CampanasPage() {
  const { supabase } = await requireUser()
  const [{ data: tpls }, { data: tags }, { data: casts }] = await Promise.all([
    supabase.from('message_templates').select('id,name,language,body_text,header_type,status,category').order('name'),
    supabase.from('tags').select('id,name,color').order('name'),
    supabase
      .from('broadcasts')
      .select('id,name,status,total_recipients,sent_count,failed_count,delivered_count,read_count,created_at')
      .order('created_at', { ascending: false })
      .limit(10),
  ])
  const approved = (tpls ?? []).filter(
    (t) => String(t.status).toLowerCase() === 'approved' && (!t.header_type || t.header_type === 'text')
  ) as { id: string; name: string; language: string | null; body_text: string }[]
  const sending = (casts ?? []).some((c) => c.status === 'sending')

  return (
    <Page>
      <PageHeader title="Campañas" subtitle="Envía una plantilla aprobada de Meta a un grupo de contactos" />
      {sending ? <AutoRefresh seconds={4} /> : null}
      <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
        <CampaignStudio templates={approved} tags={(tags ?? []) as { id: string; name: string; color: string }[]} />

        <Card>
          <CardTitle>Tus campañas</CardTitle>
          {(casts ?? []).length === 0 ? (
            <p className="text-sm text-mute">Todavía no has enviado campañas.</p>
          ) : (
            <ul className="divide-y divide-line">
              {(casts ?? []).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.name}</p>
                    <p className="text-xs text-mute">
                      {new Date(c.created_at).toLocaleDateString('es-MX', { timeZone: TZ, day: 'numeric', month: 'short' })} ·{' '}
                      {c.sent_count ?? 0} de {c.total_recipients ?? 0} enviados
                      {c.failed_count ? ` · ${c.failed_count} fallidos` : ''}
                    </p>
                  </div>
                  {c.status === 'sending' ? (
                    <Pill tone="warn">Enviando</Pill>
                  ) : c.status === 'sent' ? (
                    <Pill tone="good">Enviada</Pill>
                  ) : c.status === 'failed' ? (
                    <Pill tone="bad">Falló</Pill>
                  ) : (
                    <Pill>{c.status === 'scheduled' ? 'Programada' : 'Borrador'}</Pill>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Page>
  )
}
