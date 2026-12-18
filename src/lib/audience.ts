import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Audience } from './templates'

export type AudienceContact = { id: string; name: string | null; phone: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function allPages<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: any }>) {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data } = (await fetchPage(from, from + 999)) as { data: T[] | null }
    out.push(...(data ?? []))
    if (!data || data.length < 1000) break
  }
  return out
}

/** Contactos que recibirían la campaña, leídos con la sesión del usuario. */
export async function resolveAudience(sb: SupabaseClient, audience: Audience): Promise<AudienceContact[]> {
  let contacts: AudienceContact[]
  if (audience.type === 'tag') {
    const rows = await allPages<{ contact: AudienceContact | null }>((a, b) =>
      sb.from('contact_tags').select('contact:contacts(id,name,phone)').eq('tag_id', audience.tagId).range(a, b)
    )
    contacts = rows.map((r) => r.contact).filter(Boolean) as AudienceContact[]
  } else {
    contacts = await allPages<AudienceContact>((a, b) => sb.from('contacts').select('id,name,phone').order('id').range(a, b))
    if (audience.type === 'inactive') {
      const cutoff = new Date(Date.now() - audience.days * 86_400_000).toISOString()
      const recent = await allPages<{ contact_id: string }>((a, b) =>
        sb.from('conversations').select('contact_id').gte('last_inbound_at', cutoff).range(a, b)
      )
      const active = new Set(recent.map((r) => r.contact_id))
      contacts = contacts.filter((c) => !active.has(c.id))
    }
  }
  const seen = new Set<string>()
  return contacts.filter((c) => {
    if (!c.phone || seen.has(c.phone)) return false
    seen.add(c.phone)
    return true
  })
}

/** Cuántas variables {{n}} trae el cuerpo de una plantilla de Meta. */
export function countPlaceholders(body: string) {
  const nums = [...body.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map((m) => Number(m[1]))
  return nums.length ? Math.max(...nums) : 0
}
