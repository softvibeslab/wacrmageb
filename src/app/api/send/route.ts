import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

/**
 * Manda un mensaje que TÚ escribiste en Chats. No lo manda esta app: se lo pasa
 * a la ruta de envío de wacrm con tu misma sesión, así se aplican sus permisos,
 * límites y registro. El agente no usa esta ruta.
 */
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return NextResponse.json({ error: 'Tu sesión expiró. Vuelve a entrar.' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as { conversation_id?: string; content_text?: string } | null
  const text = body?.content_text?.trim()
  if (!body?.conversation_id || !text) return NextResponse.json({ error: 'Falta el mensaje.' }, { status: 400 })
  if (text.length > 4096) return NextResponse.json({ error: 'El mensaje es demasiado largo.' }, { status: 400 })

  // Solo se reenvían las cookies de sesión de Supabase.
  const cookieHeader = (await cookies())
    .getAll()
    .filter((c) => c.name.startsWith('sb-'))
    .map((c) => `${c.name}=${c.value}`)
    .join('; ')

  const base = process.env.WACRM_URL ?? 'https://wacrm.softvibes.cloud'
  const res = await fetch(`${base}/api/whatsapp/send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: cookieHeader, origin: base },
    body: JSON.stringify({ conversation_id: body.conversation_id, message_type: 'text', content_text: text }),
    cache: 'no-store',
  })
  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    return NextResponse.json({ error: payload?.error || 'wacrm no pudo enviar el mensaje.' }, { status: res.status })
  }
  return NextResponse.json(payload)
}
