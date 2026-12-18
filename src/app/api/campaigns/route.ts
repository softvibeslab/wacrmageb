import { after, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getAccountId } from '@/lib/account'
import { countPlaceholders, resolveAudience } from '@/lib/audience'
import { sessionCookieHeader, wacrmFetch } from '@/lib/wacrm'
import type { Audience } from '@/lib/templates'

const BATCH = 25
const PAUSE_MS = 1500
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Crea y envía una campaña que TÚ confirmaste en la app. El envío lo hace wacrm
 * (/api/whatsapp/broadcast) con tu sesión, por tandas, y queda registrado en sus Campañas.
 */
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return NextResponse.json({ error: 'Tu sesión expiró. Vuelve a entrar.' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as {
    name?: string
    templateId?: string
    audience?: Audience
    variables?: string[]
    expectedCount?: number
  } | null
  if (!body?.templateId || !body.audience || !body.name?.trim())
    return NextResponse.json({ error: 'Faltan datos de la campaña.' }, { status: 400 })

  const accountId = await getAccountId(supabase, user.id)
  if (!accountId) return NextResponse.json({ error: 'Tu usuario no está ligado a una cuenta de wacrm.' }, { status: 403 })

  const { data: tpl } = await supabase
    .from('message_templates')
    .select('name,language,body_text,header_type,status')
    .eq('id', body.templateId)
    .maybeSingle()
  if (!tpl || String(tpl.status).toLowerCase() !== 'approved')
    return NextResponse.json({ error: 'Esa plantilla no está aprobada por Meta.' }, { status: 400 })
  if (tpl.header_type && tpl.header_type !== 'text')
    return NextResponse.json({ error: 'Las plantillas con imagen o archivo se envían desde wacrm completa.' }, { status: 400 })

  const contacts = await resolveAudience(supabase, body.audience)
  if (!contacts.length) return NextResponse.json({ error: 'No hay contactos en ese público.' }, { status: 400 })
  if (body.expectedCount !== undefined && body.expectedCount !== contacts.length)
    return NextResponse.json(
      { error: `El público cambió: ahora son ${contacts.length} personas. Revisa y confirma de nuevo.`, count: contacts.length },
      { status: 409 }
    )

  const nVars = countPlaceholders(tpl.body_text as string)
  const extra = (body.variables ?? []).map((v) => String(v ?? '').slice(0, 200))
  const paramsFor = (c: { name: string | null }) =>
    Array.from({ length: nVars }, (_, i) => (i === 0 ? (c.name?.trim().split(/\s+/)[0] || 'hola') : extra[i - 1] ?? ''))

  const { data: broadcast, error } = await supabase
    .from('broadcasts')
    .insert({
      user_id: user.id,
      account_id: accountId,
      name: body.name.trim().slice(0, 120),
      template_name: tpl.name,
      template_language: tpl.language ?? 'es_MX',
      template_variables: { source: 'wacrm-simple', extra },
      audience_filter: body.audience,
      status: 'sending',
      total_recipients: contacts.length,
      sent_count: 0,
      delivered_count: 0,
      read_count: 0,
      replied_count: 0,
      failed_count: 0,
    })
    .select('id')
    .single()
  if (error || !broadcast) return NextResponse.json({ error: 'No pude crear la campaña.' }, { status: 500 })

  const rows = contacts.map((c) => ({ broadcast_id: broadcast.id, contact_id: c.id, status: 'pending', template_params: paramsFor(c) }))
  for (let i = 0; i < rows.length; i += 500) {
    const { error: rErr } = await supabase.from('broadcast_recipients').insert(rows.slice(i, i + 500))
    if (rErr) {
      await supabase.from('broadcasts').update({ status: 'failed', failed_count: contacts.length }).eq('id', broadcast.id)
      return NextResponse.json({ error: 'No pude preparar la lista de envío.' }, { status: 500 })
    }
  }

  const cookie = await sessionCookieHeader()
  const id = broadcast.id as string

  // El envío sigue después de responder; la pantalla muestra el avance.
  after(async () => {
    const sb = await createClient()
    const { data: recips } = await sb
      .from('broadcast_recipients')
      .select('id,template_params,contact:contacts(phone)')
      .eq('broadcast_id', id)
      .eq('status', 'pending')
      .limit(10000)
    const list = (recips ?? []) as unknown as { id: string; template_params: string[]; contact: { phone: string } | null }[]
    let sent = 0
    let failed = 0
    for (let i = 0; i < list.length; i += BATCH) {
      const batch = list.slice(i, i + BATCH).filter((r) => r.contact?.phone)
      const res = await wacrmFetch('/api/whatsapp/broadcast', {
        method: 'POST',
        cookie,
        body: {
          recipients: batch.map((r) => ({ phone: r.contact!.phone, params: r.template_params ?? [] })),
          template_name: tpl.name,
          template_language: tpl.language ?? 'es_MX',
        },
      })
      const results = new Map(
        ((res.json.results as { phone: string; status: string; whatsapp_message_id?: string; error?: string }[]) ?? []).map((r) => [r.phone, r])
      )
      for (const r of batch) {
        const out = results.get(r.contact!.phone)
        if (res.ok && out?.status === 'sent') {
          sent++
          await sb.from('broadcast_recipients').update({ status: 'sent', sent_at: new Date().toISOString(), whatsapp_message_id: out.whatsapp_message_id ?? null }).eq('id', r.id)
        } else {
          failed++
          await sb.from('broadcast_recipients').update({ status: 'failed', error_message: out?.error ?? String(res.json.error ?? 'Error al enviar') }).eq('id', r.id)
        }
      }
      await sb.from('broadcasts').update({ sent_count: sent, failed_count: failed }).eq('id', id)
      if (i + BATCH < list.length) await sleep(PAUSE_MS)
    }
    await sb.from('broadcasts').update({ status: failed === list.length ? 'failed' : 'sent' }).eq('id', id)
  })

  return NextResponse.json({ id, total: contacts.length })
}
