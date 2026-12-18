import { ExternalLink } from 'lucide-react'
import { requireUser } from '@/lib/supabase/server'
import { getProfile } from '@/lib/data'
import { Card, CardTitle, Page, PageHeader } from '@/components/ui/page'
import { SignOut } from '@/components/settings/sign-out'
import { InstallApp } from '@/components/settings/install-app'

export const metadata = { title: 'Ajustes' }
export const dynamic = 'force-dynamic'

export default async function AjustesPage() {
  const { supabase, user } = await requireUser()
  const profile = await getProfile(supabase, user.id)
  const wacrm = process.env.WACRM_URL ?? 'https://wacrm.softvibes.cloud'

  return (
    <Page>
      <PageHeader title="Ajustes" />
      <div className="mx-auto grid max-w-3xl gap-4 p-4 md:p-6">
        <Card>
          <CardTitle>Tu cuenta</CardTitle>
          <p className="font-medium">{profile?.full_name ?? 'Sin nombre'}</p>
          <p className="text-sm text-mute">{profile?.email ?? user.email}</p>
          <div className="mt-4"><SignOut /></div>
        </Card>
        <Card>
          <CardTitle>Instalar en tu celular</CardTitle>
          <InstallApp />
        </Card>
        <Card>
          <CardTitle>Todo lo demás</CardTitle>
          <p className="mb-3 text-sm text-mute">Equipo, plantillas de Meta, respuestas rápidas y campos personalizados siguen en wacrm completa.</p>
          <a href={`${wacrm}/settings`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] text-brand-2 hover:underline">
            Abrir wacrm completa <ExternalLink className="size-3.5" />
          </a>
        </Card>
      </div>
    </Page>
  )
}
