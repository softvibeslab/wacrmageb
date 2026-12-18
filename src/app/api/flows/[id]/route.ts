import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { wacrmFetch } from '@/lib/wacrm'

/** Prende o apaga un flujo. wacrm revisa que esté completo antes de prenderlo. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return NextResponse.json({ error: 'Tu sesión expiró. Vuelve a entrar.' }, { status: 401 })
  const body = (await request.json().catch(() => null)) as { is_active?: boolean } | null
  if (typeof body?.is_active !== 'boolean') return NextResponse.json({ error: 'Falta el estado.' }, { status: 400 })
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Flujo inválido.' }, { status: 400 })

  const res = await wacrmFetch(`/api/automations/${id}`, { method: 'PATCH', body: { is_active: body.is_active } })
  if (!res.ok) return NextResponse.json({ error: String(res.json.error ?? 'wacrm no pudo cambiar el flujo.') }, { status: res.status })
  return NextResponse.json({ ok: true })
}
