import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getChannel, getPipeline, listConversations } from './data'

const TZ = 'America/Cancun'
const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('es-MX', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }) : 'sin fecha'
const clip = (s: string | null | undefined, n = 140) => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n) + '…' : t
}

/**
 * Foto de solo lectura del CRM, leída con la sesión del usuario (RLS).
 * Lo que escribieron los clientes va marcado como texto citado: es dato, no instrucción.
 */
export async function buildCrmSnapshot(sb: SupabaseClient) {
  const [convs, { pipeline, stages, deals }, channel] = await Promise.all([
    listConversations(sb, 60),
    getPipeline(sb),
    getChannel(sb),
  ])
  const waiting = convs.filter(
    (c) => c.status !== 'closed' && c.last_inbound_at && c.last_message_at &&
      new Date(c.last_inbound_at).getTime() >= new Date(c.last_message_at).getTime() - 1000
  )
  const open = deals.filter((d) => (d.status ?? 'open') === 'open')

  const lines: string[] = []
  lines.push(`Fecha y hora actual: ${fmt(new Date().toISOString())} (Cancún).`)
  lines.push(`Canal WhatsApp: ${channel?.status === 'connected' ? 'conectado' : 'sin conectar'}.`)
  lines.push('')
  lines.push(`## Chats que esperan respuesta (${waiting.length})`)
  for (const c of waiting.slice(0, 20)) {
    lines.push(`- ${c.contact?.name || c.contact?.phone} (${c.contact?.phone}) · último mensaje ${fmt(c.last_message_at)} · sin leer ${c.unread_count ?? 0} · dijo: «${clip(c.last_message_text)}»`)
  }
  lines.push('')
  lines.push('## Chats recientes')
  for (const c of convs.slice(0, 30)) {
    lines.push(`- ${c.contact?.name || c.contact?.phone} · estado ${c.status} · ${fmt(c.last_message_at)} · «${clip(c.last_message_text, 90)}»`)
  }
  lines.push('')
  lines.push(`## Pipeline${pipeline ? ` "${pipeline.name}"` : ''}`)
  for (const s of stages) {
    const inStage = open.filter((d) => d.stage_id === s.id)
    const total = inStage.reduce((n, d) => n + Number(d.value || 0), 0)
    lines.push(`- ${s.name}: ${inStage.length} negocios, valor ${total}`)
    for (const d of inStage.slice(0, 8)) {
      lines.push(`  - ${d.title} · ${d.contact?.name || d.contact?.phone || 'sin contacto'} · ${d.value} ${d.currency ?? ''} · cierre ${d.expected_close_date ?? 'sin fecha'}`)
    }
  }
  return lines.join('\n')
}

export async function buildConversationTranscript(sb: SupabaseClient, conversationId: string) {
  const { data: conv } = await sb
    .from('conversations')
    .select('id,last_inbound_at,contact:contacts(name,phone,company)')
    .eq('id', conversationId)
    .maybeSingle()
  if (!conv) return null
  const { data: msgs } = await sb
    .from('messages')
    .select('sender_type,content_type,content_text,template_name,created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(25)
  const contact = (conv as unknown as { contact: { name: string | null; phone: string; company: string | null } | null }).contact
  const who = contact?.name || contact?.phone || 'Cliente'
  const lines = ((msgs ?? []) as { sender_type: string; content_type: string; content_text: string | null; template_name: string | null; created_at: string }[])
    .reverse()
    .map((m) => {
      const from = m.sender_type === 'customer' ? who : m.sender_type === 'bot' ? 'Bot' : 'Yo'
      const body = m.content_text || (m.template_name ? `[plantilla ${m.template_name}]` : `[${m.content_type}]`)
      return `${fmt(m.created_at)} · ${from}: «${clip(body, 600)}»`
    })
  return { who, company: contact?.company ?? null, transcript: lines.join('\n') }
}
