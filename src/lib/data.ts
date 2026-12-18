import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

export type Contact = { id: string; name: string | null; phone: string; email: string | null; company: string | null }
export type Conversation = {
  id: string
  status: 'open' | 'pending' | 'closed'
  unread_count: number | null
  last_message_text: string | null
  last_message_at: string | null
  last_inbound_at: string | null
  contact: Contact | null
}
export type Stage = { id: string; name: string; color: string; position: number; pipeline_id: string }
export type Deal = {
  id: string
  title: string
  value: number
  currency: string | null
  status: string | null
  stage_id: string
  expected_close_date: string | null
  updated_at: string | null
  contact: Pick<Contact, 'id' | 'name' | 'phone'> | null
}

const CONV_COLS =
  'id,status,unread_count,last_message_text,last_message_at,last_inbound_at,contact:contacts(id,name,phone,email,company)'

export async function listConversations(sb: SupabaseClient, limit = 200) {
  const { data } = await sb
    .from('conversations')
    .select(CONV_COLS)
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .limit(limit)
  return (data ?? []) as unknown as Conversation[]
}

export async function unreadTotal(sb: SupabaseClient) {
  const { data } = await sb.from('conversations').select('unread_count').gt('unread_count', 0).neq('status', 'closed')
  return (data ?? []).reduce((n, r: { unread_count: number | null }) => n + (r.unread_count ?? 0), 0)
}

export async function listPipelines(sb: SupabaseClient) {
  const { data } = await sb.from('pipelines').select('id,name').order('created_at')
  return (data ?? []) as { id: string; name: string }[]
}

export async function getPipeline(sb: SupabaseClient, pipelineId?: string) {
  const pipelines = await listPipelines(sb)
  const pipeline = pipelines.find((p) => p.id === pipelineId) ?? pipelines[0] ?? null
  if (!pipeline) return { pipelines, pipeline: null, stages: [] as Stage[], deals: [] as Deal[] }
  const [{ data: stages }, { data: deals }] = await Promise.all([
    sb.from('pipeline_stages').select('id,name,color,position,pipeline_id').eq('pipeline_id', pipeline.id).order('position'),
    sb
      .from('deals')
      .select('id,title,value,currency,status,stage_id,expected_close_date,updated_at,contact:contacts(id,name,phone)')
      .eq('pipeline_id', pipeline.id)
      .order('updated_at', { ascending: false }),
  ])
  return {
    pipelines,
    pipeline,
    stages: (stages ?? []) as Stage[],
    deals: (deals ?? []) as unknown as Deal[],
  }
}

/** Estado del canal de WhatsApp sin leer nunca el token (no se selecciona). */
export async function getChannel(sb: SupabaseClient) {
  const { data } = await sb
    .from('whatsapp_config')
    .select('status,phone_number_id,waba_id,connected_at,registered_at,subscribed_apps_at,last_registration_error')
    .limit(1)
    .maybeSingle()
  return data as null | {
    status: 'connected' | 'disconnected'
    phone_number_id: string
    waba_id: string | null
    connected_at: string | null
    registered_at: string | null
    subscribed_apps_at: string | null
    last_registration_error: string | null
  }
}

export async function getProfile(sb: SupabaseClient, userId: string) {
  const { data } = await sb.from('profiles').select('full_name,email').eq('user_id', userId).maybeSingle()
  return data as { full_name: string; email: string } | null
}
