'use server'

import { requireUser } from '@/lib/supabase/server'
import { resolveAudience } from '@/lib/audience'
import type { Audience } from '@/lib/templates'

export async function countAudience(audience: Audience) {
  const { supabase } = await requireUser()
  const list = await resolveAudience(supabase, audience)
  return list.length
}
