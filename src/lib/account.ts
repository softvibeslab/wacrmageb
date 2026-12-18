import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

/** Cuenta de wacrm del usuario (todas las tablas nuevas la piden desde la migración 017). */
export async function getAccountId(sb: SupabaseClient, userId: string) {
  const { data } = await sb.from('profiles').select('account_id').eq('user_id', userId).maybeSingle()
  return (data?.account_id as string | undefined) ?? null
}

/** Busca una etiqueta por nombre y la crea si no existe. Devuelve su id. */
export async function ensureTag(sb: SupabaseClient, userId: string, accountId: string, name: string, color: string) {
  const { data: found } = await sb.from('tags').select('id').ilike('name', name).limit(1).maybeSingle()
  if (found?.id) return found.id as string
  const { data, error } = await sb
    .from('tags')
    .insert({ user_id: userId, account_id: accountId, name, color })
    .select('id')
    .single()
  if (error || !data) throw new Error(`No pude crear la etiqueta ${name}`)
  return data.id as string
}
