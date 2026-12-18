import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const TZ = 'America/Cancun'

export function timeShort(iso?: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toLocaleDateString('es-MX', { timeZone: TZ }) === now.toLocaleDateString('es-MX', { timeZone: TZ })
  if (sameDay) return d.toLocaleTimeString('es-MX', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
  const diffDays = (now.getTime() - d.getTime()) / 86_400_000
  if (diffDays < 6) return d.toLocaleDateString('es-MX', { timeZone: TZ, weekday: 'short' })
  return d.toLocaleDateString('es-MX', { timeZone: TZ, day: 'numeric', month: 'short' })
}

export function money(value: number | string | null | undefined, currency = 'MXN') {
  const n = Number(value ?? 0)
  try {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)
  } catch {
    return `$${n.toLocaleString('es-MX')}`
  }
}

export function initials(name?: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}

/** Horas que quedan de la ventana de 24 h de WhatsApp desde el último mensaje del cliente. */
export function windowHoursLeft(lastInboundAt?: string | null) {
  if (!lastInboundAt) return null
  const left = 24 - (Date.now() - new Date(lastInboundAt).getTime()) / 3_600_000
  return left > 0 ? Math.floor(left) : 0
}

export function displayName(c?: { name?: string | null; phone?: string | null } | null) {
  return c?.name?.trim() || c?.phone || 'Sin nombre'
}
