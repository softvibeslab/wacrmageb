import { ExternalLink, Hourglass } from 'lucide-react'
import { Empty, Page, PageHeader } from '@/components/ui/page'

export const metadata = { title: 'Campañas' }

export default function PageCampanas() {
  const wacrm = process.env.WACRM_URL ?? 'https://wacrm.softvibes.cloud'
  return (
    <Page>
      <PageHeader title="Campañas" subtitle="Envíos masivos con plantillas aprobadas de Meta" />
      <Empty
        icon={<Hourglass className="size-6" />}
        title="Llega en la segunda versión"
        text="Por ahora se maneja en wacrm completa, con todo lo que ya tiene."
        action={
          <a href={wacrm} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-panel-2 px-3 py-2 text-sm text-ink">
            Abrir wacrm completa <ExternalLink className="size-3.5" />
          </a>
        }
      />
    </Page>
  )
}
