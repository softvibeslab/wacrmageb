/** Plantillas sencillas de la app: embudos, campañas y flujos. Se editan aquí. */

export type FunnelTemplate = {
  id: string
  name: string
  description: string
  stages: { name: string; color: string }[]
}

export const FUNNEL_TEMPLATES: FunnelTemplate[] = [
  {
    id: 'talleres',
    name: 'Talleres y clases',
    description: 'Para inscribir gente a un taller, clase o curso.',
    stages: [
      { name: 'Interesado', color: '#3b82f6' },
      { name: 'Info enviada', color: '#eab308' },
      { name: 'Apartó lugar', color: '#f97316' },
      { name: 'Pagó', color: '#8b5cf6' },
      { name: 'Asistió', color: '#22c55e' },
    ],
  },
  {
    id: 'ventas',
    name: 'Ventas por WhatsApp',
    description: 'El embudo clásico de ventas, de lead a cliente.',
    stages: [
      { name: 'Nuevo lead', color: '#3b82f6' },
      { name: 'Calificado', color: '#eab308' },
      { name: 'Propuesta', color: '#f97316' },
      { name: 'Negociación', color: '#8b5cf6' },
      { name: 'Ganado', color: '#22c55e' },
    ],
  },
  {
    id: 'pedidos',
    name: 'Pedidos',
    description: 'Para pedidos que llegan por WhatsApp hasta que se entregan y pagan.',
    stages: [
      { name: 'Pedido recibido', color: '#3b82f6' },
      { name: 'Confirmado', color: '#eab308' },
      { name: 'En preparación', color: '#f97316' },
      { name: 'Entregado', color: '#8b5cf6' },
      { name: 'Pagado', color: '#22c55e' },
    ],
  },
]

export type Audience =
  | { type: 'all' }
  | { type: 'tag'; tagId: string }
  | { type: 'inactive'; days: number }

export type CampaignTemplate = {
  id: string
  name: string
  description: string
  defaultAudience: Audience['type']
  /** Texto sugerido para pedir la plantilla a Meta si aún no tienes una. */
  suggestedText: string
}

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: 'invitacion',
    name: 'Invitación a taller o clase',
    description: 'Invita a tus contactos a tu próximo taller, clase o evento.',
    defaultAudience: 'all',
    suggestedText:
      'Hola {{1}}, te invito a mi próximo taller. Aprenderás paso a paso y en vivo. ¿Te aparto un lugar?',
  },
  {
    id: 'recordatorio',
    name: 'Recordatorio un día antes',
    description: 'Recuerda a los inscritos que su evento es mañana.',
    defaultAudience: 'tag',
    suggestedText: 'Hola {{1}}, te recuerdo que mañana es el taller. ¡Te espero!',
  },
  {
    id: 'reactivar',
    name: 'Reactivar contactos',
    description: 'Escribe a quien no te ha escrito en los últimos 30 días.',
    defaultAudience: 'inactive',
    suggestedText: 'Hola {{1}}, hace tiempo que no platicamos. Tengo algo nuevo que te puede interesar, ¿te cuento?',
  },
  {
    id: 'promocion',
    name: 'Promoción de temporada',
    description: 'Avisa de una oferta o novedad por tiempo limitado.',
    defaultAudience: 'all',
    suggestedText: 'Hola {{1}}, esta semana tenemos una promoción especial para ti. ¿Quieres conocer los detalles?',
  },
]

export type FlowField = { key: string; label: string; type: 'text' | 'textarea' | 'pipeline'; default: string }

export type FlowTemplate = {
  id: string
  name: string
  description: string
  fields: FlowField[]
}

export const FLOW_TEMPLATES: FlowTemplate[] = [
  {
    id: 'bienvenida',
    name: 'Bienvenida',
    description: 'Cuando alguien te escribe por primera vez, le responde y le pone la etiqueta "nuevo".',
    fields: [
      {
        key: 'text',
        label: 'Mensaje de bienvenida',
        type: 'textarea',
        default: '¡Hola! Gracias por escribirnos. En un momento te atendemos.',
      },
    ],
  },
  {
    id: 'palabra-clave',
    name: 'Palabra clave',
    description: 'Si el mensaje trae una palabra (por ejemplo "info" o "taller"), responde y pone una etiqueta.',
    fields: [
      { key: 'keywords', label: 'Palabras (separadas por coma)', type: 'text', default: 'info, taller, precio' },
      {
        key: 'text',
        label: 'Respuesta',
        type: 'textarea',
        default: '¡Claro! Te comparto la información del taller. ¿Quieres que te aparte un lugar?',
      },
      { key: 'tag', label: 'Etiqueta que se pone', type: 'text', default: 'interesado' },
    ],
  },
  {
    id: 'fuera-horario',
    name: 'Fuera de horario',
    description: 'Si escriben fuera de tu horario, manda un aviso automático.',
    fields: [
      { key: 'hours', label: 'Horario sin atención (de–a, 24 h)', type: 'text', default: '19:00-09:00' },
      {
        key: 'text',
        label: 'Aviso',
        type: 'textarea',
        default: 'Gracias por tu mensaje. Ahorita estamos fuera de horario; te respondemos mañana a primera hora.',
      },
    ],
  },
  {
    id: 'contacto-nuevo',
    name: 'Contacto nuevo al embudo',
    description: 'Cada contacto nuevo entra como negocio en la primera etapa de tu embudo.',
    fields: [
      { key: 'pipeline', label: 'Embudo', type: 'pipeline', default: '' },
      { key: 'title', label: 'Nombre del negocio', type: 'text', default: 'Nuevo contacto de WhatsApp' },
    ],
  },
  {
    id: 'botones',
    name: 'Botones Sí me interesa / No gracias',
    description:
      'Cuando escriben una palabra, manda una pregunta con dos botones y etiqueta a cada quien según lo que toque.',
    fields: [
      { key: 'keywords', label: 'Palabras que lo activan', type: 'text', default: 'precio, costo, informes' },
      {
        key: 'question',
        label: 'Pregunta',
        type: 'textarea',
        default: '¿Te gustaría inscribirte al próximo taller?',
      },
    ],
  },
]
