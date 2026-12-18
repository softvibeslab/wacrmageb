import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { ensureTag } from './account'

type Step = { step_type: string; step_config: Record<string, unknown>; branch?: 'yes' | 'no'; parent_index?: number }
export type AutomationDraft = {
  name: string
  description: string
  trigger_type: string
  trigger_config: Record<string, unknown>
  steps: Step[]
}

const words = (s: string) =>
  s
    .split(',')
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, 20)

const clip = (s: string | undefined, n: number) => String(s ?? '').trim().slice(0, n)

/**
 * Convierte una plantilla de flujo con sus valores en una o más automatizaciones
 * de wacrm (mismo formato que su constructor). Todas se crean apagadas.
 */
export async function buildFlow(
  sb: SupabaseClient,
  ctx: { userId: string; accountId: string },
  templateId: string,
  v: Record<string, string>
): Promise<AutomationDraft[]> {
  switch (templateId) {
    case 'bienvenida': {
      const tag = await ensureTag(sb, ctx.userId, ctx.accountId, 'nuevo', '#3b82f6')
      return [
        {
          name: 'Bienvenida',
          description: 'Responde al primer mensaje y etiqueta como nuevo.',
          trigger_type: 'first_inbound_message',
          trigger_config: {},
          steps: [
            { step_type: 'send_message', step_config: { text: clip(v.text, 1000) } },
            { step_type: 'add_tag', step_config: { tag_id: tag } },
          ],
        },
      ]
    }
    case 'palabra-clave': {
      const kws = words(v.keywords)
      if (!kws.length) throw new Error('Escribe al menos una palabra.')
      const tag = await ensureTag(sb, ctx.userId, ctx.accountId, clip(v.tag, 40) || 'interesado', '#eab308')
      return [
        {
          name: `Palabra clave: ${kws.join(', ')}`.slice(0, 100),
          description: 'Responde cuando el mensaje trae una de las palabras y pone una etiqueta.',
          trigger_type: 'keyword_match',
          trigger_config: { keywords: kws, match_type: 'word', case_sensitive: false },
          steps: [
            { step_type: 'send_message', step_config: { text: clip(v.text, 1000) } },
            { step_type: 'add_tag', step_config: { tag_id: tag } },
          ],
        },
      ]
    }
    case 'fuera-horario': {
      const hours = clip(v.hours, 11)
      if (!/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(hours)) throw new Error('Escribe el horario como 19:00-09:00.')
      return [
        {
          name: 'Fuera de horario',
          description: `Aviso automático entre ${hours.replace('-', ' y ')} (hora de Cancún).`,
          trigger_type: 'new_message_received',
          trigger_config: {},
          steps: [
            { step_type: 'condition', step_config: { subject: 'time_of_day', operand: hours, timezone: 'America/Cancun' } },
            { step_type: 'send_message', step_config: { text: clip(v.text, 1000) }, parent_index: 0, branch: 'yes' },
          ],
        },
      ]
    }
    case 'contacto-nuevo': {
      if (!v.pipeline) throw new Error('Elige un embudo.')
      const { data: stage } = await sb
        .from('pipeline_stages')
        .select('id')
        .eq('pipeline_id', v.pipeline)
        .order('position')
        .limit(1)
        .maybeSingle()
      if (!stage) throw new Error('Ese embudo no tiene etapas.')
      return [
        {
          name: 'Contacto nuevo al embudo',
          description: 'Cada contacto nuevo entra como negocio en la primera etapa.',
          trigger_type: 'new_contact_created',
          trigger_config: {},
          steps: [
            {
              step_type: 'create_deal',
              step_config: { pipeline_id: v.pipeline, stage_id: stage.id, title: clip(v.title, 120) || 'Nuevo contacto de WhatsApp', value: 0 },
            },
          ],
        },
      ]
    }
    case 'botones': {
      const kws = words(v.keywords)
      if (!kws.length) throw new Error('Escribe al menos una palabra.')
      const yes = await ensureTag(sb, ctx.userId, ctx.accountId, 'interesado', '#22c55e')
      const no = await ensureTag(sb, ctx.userId, ctx.accountId, 'no interesado', '#9ca3af')
      return [
        {
          name: 'Pregunta con botones',
          description: 'Manda la pregunta con los botones Sí me interesa / No gracias.',
          trigger_type: 'keyword_match',
          trigger_config: { keywords: kws, match_type: 'word', case_sensitive: false },
          steps: [
            {
              step_type: 'send_buttons',
              step_config: {
                kind: 'buttons',
                body: clip(v.question, 1000) || '¿Te interesa?',
                buttons: [
                  { id: 'wacrm_si_interesa', title: 'Sí me interesa' },
                  { id: 'wacrm_no_gracias', title: 'No gracias' },
                ],
              },
            },
          ],
        },
        {
          name: 'Botón: Sí me interesa',
          description: 'Etiqueta como interesado a quien toca Sí me interesa.',
          trigger_type: 'interactive_reply',
          trigger_config: { reply_ids: ['wacrm_si_interesa'] },
          steps: [
            { step_type: 'add_tag', step_config: { tag_id: yes } },
            { step_type: 'send_message', step_config: { text: '¡Perfecto! En un momento te comparto los detalles.' } },
          ],
        },
        {
          name: 'Botón: No gracias',
          description: 'Etiqueta como no interesado a quien toca No gracias.',
          trigger_type: 'interactive_reply',
          trigger_config: { reply_ids: ['wacrm_no_gracias'] },
          steps: [{ step_type: 'add_tag', step_config: { tag_id: no } }],
        },
      ]
    }
  }
  throw new Error('Esa plantilla no existe.')
}
