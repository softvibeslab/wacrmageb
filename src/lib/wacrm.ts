import 'server-only'
import { cookies } from 'next/headers'

/** Cookies de sesión de Supabase del usuario, para que wacrm aplique sus mismos permisos. */
export async function sessionCookieHeader() {
  return (await cookies())
    .getAll()
    .filter((c) => c.name.startsWith('sb-'))
    .map((c) => `${c.name}=${c.value}`)
    .join('; ')
}

export const WACRM_URL = process.env.WACRM_URL ?? 'https://wacrm.softvibes.cloud'

/** Llama a una ruta de la wacrm completa con la sesión del usuario. */
export async function wacrmFetch(path: string, init: { method?: string; body?: unknown; cookie?: string } = {}) {
  const cookie = init.cookie ?? (await sessionCookieHeader())
  const res = await fetch(`${WACRM_URL}${path}`, {
    method: init.method ?? 'GET',
    headers: { 'content-type': 'application/json', cookie, origin: WACRM_URL },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: 'no-store',
  })
  const json = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, json: json as Record<string, unknown> }
}
