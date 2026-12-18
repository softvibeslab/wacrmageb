import Link from 'next/link'
import { requireUser } from '@/lib/supabase/server'
import { getPipeline } from '@/lib/data'
import { Page, PageHeader } from '@/components/ui/page'
import { Board } from '@/components/pipeline/board'
import { FunnelPicker } from '@/components/pipeline/funnel-picker'
import { NewDeal } from '@/components/pipeline/new-deal'
import { cn, money } from '@/lib/utils'

export const metadata = { title: 'Pipeline' }
export const dynamic = 'force-dynamic'

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ p?: string; nuevo?: string }> }) {
  const { p, nuevo } = await searchParams
  const { supabase } = await requireUser()
  const { pipelines, pipeline, stages, deals } = await getPipeline(supabase, p)

  if (!pipeline || nuevo) {
    return (
      <Page>
        <PageHeader
          title="Elige un embudo"
          subtitle={pipeline ? 'Agrega otro embudo con una plantilla' : 'Todavía no tienes embudo: empieza con una plantilla'}
          actions={pipeline ? <Link href="/pipeline" className="rounded-xl px-3 py-2 text-sm text-ink-2 hover:bg-panel-2">Cancelar</Link> : null}
        />
        <FunnelPicker />
      </Page>
    )
  }

  const open = deals.filter((d) => (d.status ?? 'open') === 'open')
  const total = open.reduce((n, d) => n + Number(d.value || 0), 0)

  return (
    <Page className="flex flex-col overflow-hidden">
      <PageHeader
        title={pipeline.name}
        subtitle={`${open.length} negocios abiertos · ${money(total, open[0]?.currency ?? 'MXN')}`}
        actions={<NewDeal pipelineId={pipeline.id} stages={stages} />}
      />
      <nav className="flex gap-1.5 overflow-x-auto border-b border-line px-4 py-2 md:px-6" aria-label="Embudos">
        {pipelines.map((pl) => (
          <Link
            key={pl.id}
            href={`/pipeline?p=${pl.id}`}
            className={cn(
              'shrink-0 rounded-full px-3 py-1 text-xs font-medium',
              pl.id === pipeline.id ? 'bg-brand-bg text-brand-3' : 'bg-panel-2 text-ink-2 hover:text-ink'
            )}
          >
            {pl.name}
          </Link>
        ))}
        <Link href="/pipeline?nuevo=1" className="shrink-0 rounded-full border border-dashed border-line px-3 py-1 text-xs text-mute hover:text-ink">
          + Otro embudo
        </Link>
      </nav>
      <Board stages={stages} deals={open} />
    </Page>
  )
}
