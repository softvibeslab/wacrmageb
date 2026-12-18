import { KanbanSquare } from 'lucide-react'
import { requireUser } from '@/lib/supabase/server'
import { getPipeline } from '@/lib/data'
import { Empty, Page, PageHeader } from '@/components/ui/page'
import { Board } from '@/components/pipeline/board'
import { money } from '@/lib/utils'

export const metadata = { title: 'Pipeline' }
export const dynamic = 'force-dynamic'

export default async function PipelinePage() {
  const { supabase } = await requireUser()
  const { pipeline, stages, deals } = await getPipeline(supabase)
  const open = deals.filter((d) => (d.status ?? 'open') === 'open')
  const total = open.reduce((n, d) => n + Number(d.value || 0), 0)

  return (
    <Page className="flex flex-col overflow-hidden">
      <PageHeader title={pipeline?.name ?? 'Pipeline'} subtitle={`${open.length} negocios abiertos · ${money(total, open[0]?.currency ?? 'MXN')}`} />
      {!pipeline ? (
        <Empty icon={<KanbanSquare className="size-6" />} title="Aún no tienes pipeline" text="Créalo en wacrm completa y aparecerá aquí." />
      ) : (
        <Board stages={stages} deals={open} />
      )}
    </Page>
  )
}
