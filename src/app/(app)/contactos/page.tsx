import Link from 'next/link'
import { Search, Users } from 'lucide-react'
import { requireUser } from '@/lib/supabase/server'
import { Avatar, Empty, Page, PageHeader } from '@/components/ui/page'
import { displayName } from '@/lib/utils'

export const metadata = { title: 'Contactos' }
export const dynamic = 'force-dynamic'

const PAGE = 50

export default async function ContactosPage({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  const { q = '', p = '1' } = await searchParams
  const page = Math.max(1, Number(p) || 1)
  const { supabase } = await requireUser()

  let query = supabase
    .from('contacts')
    .select('id,name,phone,email,company,conversations(id)', { count: 'exact' })
    .order('name', { ascending: true, nullsFirst: false })
    .range((page - 1) * PAGE, page * PAGE - 1)
  const term = q.trim().replace(/[%,()]/g, '')
  if (term) query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%,email.ilike.%${term}%,company.ilike.%${term}%`)
  const { data, count } = await query
  const rows = (data ?? []) as { id: string; name: string | null; phone: string; email: string | null; company: string | null; conversations: { id: string }[] }[]
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE))
  const link = (n: number) => `/contactos?${new URLSearchParams({ ...(term ? { q: term } : {}), p: String(n) })}`

  return (
    <Page>
      <PageHeader title="Contactos" subtitle={`${total.toLocaleString('es-MX')} contactos`} />
      <div className="mx-auto max-w-4xl p-4 md:p-6">
        <form className="mb-4 flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2">
          <Search className="size-4 text-mute-2" />
          <input name="q" defaultValue={term} placeholder="Buscar por nombre, teléfono, correo o empresa" className="w-full bg-transparent text-sm outline-none placeholder:text-mute-2" />
        </form>
        {rows.length === 0 ? (
          <Empty icon={<Users className="size-6" />} title="Sin resultados" text={term ? 'Prueba con otra palabra.' : 'Importa tus contactos en wacrm completa.'} />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel">
            {rows.map((c) => {
              const conv = c.conversations?.[0]?.id
              const inner = (
                <>
                  <Avatar name={displayName(c)} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{displayName(c)}</p>
                    <p className="truncate text-[13px] text-mute">
                      {c.phone}
                      {c.company ? ` · ${c.company}` : ''}
                    </p>
                  </div>
                  {conv ? <span className="text-xs text-brand-2">Abrir chat</span> : null}
                </>
              )
              return (
                <li key={c.id}>
                  {conv ? (
                    <Link href={`/chats/${conv}`} className="flex items-center gap-3 px-4 py-3 hover:bg-panel-2">{inner}</Link>
                  ) : (
                    <div className="flex items-center gap-3 px-4 py-3">{inner}</div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {pages > 1 ? (
          <nav className="mt-4 flex items-center justify-between text-sm">
            {page > 1 ? <Link href={link(page - 1)} className="rounded-lg bg-panel-2 px-3 py-1.5">Anterior</Link> : <span />}
            <span className="text-mute">Página {page} de {pages}</span>
            {page < pages ? <Link href={link(page + 1)} className="rounded-lg bg-panel-2 px-3 py-1.5">Siguiente</Link> : <span />}
          </nav>
        ) : null}
      </div>
    </Page>
  )
}
