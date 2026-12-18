'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/supabase/server'
import { getAccountId } from '@/lib/account'
import { FUNNEL_TEMPLATES } from '@/lib/templates'

type Result = { ok: true; id?: string } | { ok: false; error: string }

export async function createFunnel(templateId: string): Promise<Result> {
  const tpl = FUNNEL_TEMPLATES.find((t) => t.id === templateId)
  if (!tpl) return { ok: false, error: 'Esa plantilla no existe.' }
  const { supabase, user } = await requireUser()
  const accountId = await getAccountId(supabase, user.id)
  if (!accountId) return { ok: false, error: 'Tu usuario no está ligado a una cuenta de wacrm.' }

  const { data: pipeline, error } = await supabase
    .from('pipelines')
    .insert({ user_id: user.id, account_id: accountId, name: tpl.name })
    .select('id')
    .single()
  if (error || !pipeline) return { ok: false, error: 'No pude crear el embudo. Revisa tus permisos en wacrm.' }

  const { error: stErr } = await supabase
    .from('pipeline_stages')
    .insert(tpl.stages.map((s, i) => ({ pipeline_id: pipeline.id, name: s.name, color: s.color, position: i })))
  if (stErr) {
    await supabase.from('pipelines').delete().eq('id', pipeline.id)
    return { ok: false, error: 'No pude crear las etapas del embudo.' }
  }
  revalidatePath('/pipeline')
  return { ok: true, id: pipeline.id as string }
}

export async function searchContacts(q: string) {
  const { supabase } = await requireUser()
  const term = q.trim().replace(/[%,()]/g, '')
  if (term.length < 2) return []
  const { data } = await supabase
    .from('contacts')
    .select('id,name,phone')
    .or(`name.ilike.%${term}%,phone.ilike.%${term}%`)
    .order('name')
    .limit(8)
  return (data ?? []) as { id: string; name: string | null; phone: string }[]
}

export async function createDeal(input: {
  pipelineId: string
  stageId: string
  contactId: string
  title: string
  value: number
  closeDate?: string
}): Promise<Result> {
  const title = input.title.trim()
  if (!title || !input.contactId || !input.stageId) return { ok: false, error: 'Faltan el nombre o el contacto.' }
  const { supabase, user } = await requireUser()
  const accountId = await getAccountId(supabase, user.id)
  if (!accountId) return { ok: false, error: 'Tu usuario no está ligado a una cuenta de wacrm.' }
  const { data: acct } = await supabase.from('accounts').select('default_currency').eq('id', accountId).maybeSingle()

  const { error } = await supabase.from('deals').insert({
    user_id: user.id,
    account_id: accountId,
    pipeline_id: input.pipelineId,
    stage_id: input.stageId,
    contact_id: input.contactId,
    title: title.slice(0, 200),
    value: Number.isFinite(input.value) && input.value > 0 ? input.value : 0,
    currency: (acct?.default_currency as string | undefined) ?? 'MXN',
    expected_close_date: input.closeDate || null,
    status: 'open',
  })
  if (error) return { ok: false, error: 'No pude guardar el negocio.' }
  revalidatePath('/pipeline')
  return { ok: true }
}
