import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAccountId } from '@/lib/account'
import { buildFlow } from '@/lib/flow-builder'
import { wacrmFetch } from '@/lib/wacrm'

/** Crea un flujo desde una plantilla. Se guarda apagado en las automatizaciones de wacrm. */
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return NextResponse.json({ error: 'Tu sesión expiró. Vuelve a entrar.' }, { status: 401 })
  const body = (await request.json().catch(() => null)) as { templateId?: string; values?: Record<string, string> } | null
  if (!body?.templateId) return NextResponse.json({ error: 'Falta la plantilla.' }, { status: 400 })

  const accountId = await getAccountId(supabase, data.user.id)
  if (!accountId) return NextResponse.json({ error: 'Tu usuario no está ligado a una cuenta de wacrm.' }, { status: 403 })

  let drafts
  try {
    drafts = await buildFlow(supabase, { userId: data.user.id, accountId }, body.templateId, body.values ?? {})
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'No pude armar el flujo.' }, { status: 400 })
  }

  const created: string[] = []
  for (const d of drafts) {
    const res = await wacrmFetch('/api/automations', { method: 'POST', body: { ...d, is_active: false } })
    if (!res.ok) {
      return NextResponse.json(
        { error: String(res.json.error ?? 'wacrm no pudo guardar el flujo.'), created },
        { status: res.status }
      )
    }
    created.push(String((res.json.automation as { id?: string } | undefined)?.id ?? ''))
  }
  return NextResponse.json({ created })
}
