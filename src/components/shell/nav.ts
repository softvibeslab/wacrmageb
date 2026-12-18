import {
  Bot, Home, KanbanSquare, Megaphone, MessageCircle, Plug, RadioTower, Settings, Users, Workflow,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = { href: string; label: string; icon: LucideIcon; soon?: boolean }
export type NavGroup = { label: string; items: NavItem[] }

/**
 * El menú se arma desde aquí. Para sumar un módulo nuevo basta con agregarlo
 * a su grupo: el menú de escritorio y el de celular lo toman solos.
 */
export const NAV: NavGroup[] = [
  {
    label: 'Trabajo',
    items: [
      { href: '/hoy', label: 'Hoy', icon: Home },
      { href: '/agente', label: 'Agente', icon: Bot },
      { href: '/chats', label: 'Chats', icon: MessageCircle },
      { href: '/contactos', label: 'Contactos', icon: Users },
      { href: '/pipeline', label: 'Pipeline', icon: KanbanSquare },
    ],
  },
  {
    label: 'Crecer',
    items: [
      { href: '/campanas', label: 'Campañas', icon: Megaphone, soon: true },
      { href: '/flujos', label: 'Flujos', icon: Workflow, soon: true },
    ],
  },
  {
    label: 'Conexiones',
    items: [
      { href: '/canales', label: 'Canales', icon: RadioTower },
      { href: '/integrar', label: 'Integrar', icon: Plug },
    ],
  },
]

export const SETTINGS: NavItem = { href: '/ajustes', label: 'Ajustes', icon: Settings }

/** Los cuatro fijos de la barra inferior en celular; el resto va en "Más". */
export const MOBILE_PRIMARY = ['/hoy', '/agente', '/chats', '/pipeline']

export const ALL_ITEMS: NavItem[] = [...NAV.flatMap((g) => g.items), SETTINGS]
