import { requireUser } from '@/lib/supabase/server'
import { listPipelines } from '@/lib/data'
import { Page, PageHeader } from '@/components/ui/page'
import { FlowStudio } from '@/components/flows/flow-studio'

export const metadata = { title: 'Flujos' }
export const dynamic = 'force-dynamic'

export default async function FlujosPage() {
  const { supabase } = await requireUser()
  const [{ data: autos }, pipelines] = await Promise.all([
    supabase
      .from('automations')
      .select('id,name,description,is_active,execution_count,last_executed_at,trigger_type')
      .order('created_at', { ascending: false }),
    listPipelines(supabase),
  ])
  return (
    <Page>
      <PageHeader title="Flujos" subtitle="Respuestas automáticas que se prenden con un interruptor" />
      <FlowStudio
        automations={(autos ?? []) as { id: string; name: string; description: string | null; is_active: boolean; execution_count: number }[]}
        pipelines={pipelines}
      />
    </Page>
  )
}
