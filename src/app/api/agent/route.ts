import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { buildConversationTranscript, buildCrmSnapshot } from '@/lib/crm-context'
import { AGENT_RULES, askHermes, type ChatMsg } from '@/lib/hermes'

export const maxDuration = 120

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return NextResponse.json({ error: 'Tu sesión expiró. Vuelve a entrar.' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as
    | { mode: 'suggest'; conversation_id: string }
    | { mode: 'chat'; messages: { role: 'user' | 'assistant'; content: string }[] }
    | null
  if (!body) return NextResponse.json({ error: 'Petición vacía.' }, { status: 400 })

  try {
    if (body.mode === 'suggest') {
      const conv = await buildConversationTranscript(supabase, body.conversation_id)
      if (!conv) return NextResponse.json({ error: 'No encontré ese chat.' }, { status: 404 })
      const reply = await askHermes([
        { role: 'system', content: AGENT_RULES },
        {
          role: 'user',
          content: `Redacta la siguiente respuesta que YO mandaría a ${conv.who}${conv.company ? ` (${conv.company})` : ''} por WhatsApp. Devuelve solo el texto del mensaje, corto, cálido y en mi voz, sin comillas ni explicación.\n\nConversación:\n${conv.transcript}`,
        },
      ])
      return NextResponse.json({ reply })
    }

    if (body.mode === 'chat') {
      const history = (body.messages ?? []).slice(-12).filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      if (!history.length || history[history.length - 1].role !== 'user')
        return NextResponse.json({ error: 'Falta tu pregunta.' }, { status: 400 })
      const snapshot = await buildCrmSnapshot(supabase)
      const messages: ChatMsg[] = [
        { role: 'system', content: `${AGENT_RULES}\n\nDatos actuales del CRM (solo lectura):\n${snapshot}` },
        ...history.map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })),
      ]
      const reply = await askHermes(messages)
      return NextResponse.json({ reply })
    }

    return NextResponse.json({ error: 'Modo desconocido.' }, { status: 400 })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Error'
    return NextResponse.json({ error: `El agente no está disponible: ${msg}` }, { status: 502 })
  }
}
