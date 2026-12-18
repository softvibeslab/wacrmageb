'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn, displayName, timeShort } from '@/lib/utils'
import { Avatar } from '@/components/ui/page'
import type { Conversation } from '@/lib/data'

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'sin-leer', label: 'Sin leer' },
  { id: 'esperan', label: 'Esperan' },
  { id: 'pendientes', label: 'Pendientes' },
  { id: 'cerrados', label: 'Cerrados' },
] as const

function waitsReply(c: Conversation) {
  return (
    c.status !== 'closed' &&
    !!c.last_inbound_at &&
    !!c.last_message_at &&
    new Date(c.last_inbound_at).getTime() >= new Date(c.last_message_at).getTime() - 1000
  )
}

export function ChatList({ initial }: { initial: Conversation[] }) {
  const path = usePathname()
  const router = useRouter()
  const params = useSearchParams()
  const [q, setQ] = useState('')
  const filter = (params.get('f') ?? 'todos') as (typeof FILTERS)[number]['id']
  const activeId = path.split('/')[2]

  // Cuando llega un mensaje o cambia un chat, se refresca la lista desde el servidor.
  useEffect(() => {
    const sb = createClient()
    const ch = sb
      .channel('chat-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => router.refresh())
      .subscribe()
    return () => {
      sb.removeChannel(ch)
    }
  }, [router])

  const counts = useMemo(
    () => ({
      'sin-leer': initial.filter((c) => (c.unread_count ?? 0) > 0 && c.status !== 'closed').length,
      esperan: initial.filter(waitsReply).length,
    }),
    [initial]
  )

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return initial.filter((c) => {
      if (filter === 'sin-leer' && !((c.unread_count ?? 0) > 0 && c.status !== 'closed')) return false
      if (filter === 'esperan' && !waitsReply(c)) return false
      if (filter === 'pendientes' && c.status !== 'pending') return false
      if (filter === 'cerrados' && c.status !== 'closed') return false
      if (filter === 'todos' && c.status === 'closed') return false
      if (!term) return true
      return (
        (c.contact?.name ?? '').toLowerCase().includes(term) ||
        (c.contact?.phone ?? '').replace(/\s/g, '').includes(term.replace(/\s/g, ''))
      )
    })
  }, [initial, q, filter])

  return (
    <aside
      className={cn(
        'flex h-full w-full flex-col border-r border-line bg-panel md:w-[340px] md:shrink-0',
        activeId ? 'hidden md:flex' : 'flex'
      )}
    >
      <div className="space-y-3 p-4 pb-2">
        <h1 className="text-lg font-semibold">Chats</h1>
        <label className="flex items-center gap-2 rounded-xl bg-base px-3 py-2">
          <Search className="size-4 text-mute-2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar nombre o teléfono"
            className="w-full bg-transparent text-sm outline-none placeholder:text-mute-2"
          />
        </label>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {FILTERS.map((f) => {
            const n = f.id === 'sin-leer' || f.id === 'esperan' ? counts[f.id] : 0
            return (
              <Link
                key={f.id}
                href={f.id === 'todos' ? path : `${path}?f=${f.id}`}
                replace
                className={cn(
                  'shrink-0 rounded-full px-3 py-1 text-xs font-medium',
                  filter === f.id ? 'bg-brand-bg text-brand-3' : 'bg-panel-2 text-ink-2 hover:text-ink'
                )}
              >
                {f.label}
                {n ? ` · ${n}` : ''}
              </Link>
            )
          })}
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto px-2 pb-4">
        {list.length === 0 ? (
          <li className="px-3 py-10 text-center text-sm text-mute">No hay chats aquí.</li>
        ) : (
          list.map((c) => {
            const unread = c.unread_count ?? 0
            return (
              <li key={c.id}>
                <Link
                  href={`/chats/${c.id}${filter !== 'todos' ? `?f=${filter}` : ''}`}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-2.5 py-2.5',
                    c.id === activeId ? 'bg-panel-2' : 'hover:bg-[#343434]'
                  )}
                >
                  <Avatar name={displayName(c.contact)} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={cn('truncate text-[14px]', unread ? 'font-semibold' : 'font-medium')}>
                        {displayName(c.contact)}
                      </span>
                      <span className={cn('shrink-0 text-[11px]', unread ? 'text-brand-2' : 'text-mute-2')}>
                        {timeShort(c.last_message_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn('truncate text-[13px]', unread ? 'text-ink-2' : 'text-mute')}>
                        {c.last_message_text || 'Sin mensajes'}
                      </p>
                      {unread ? (
                        <span className="grid min-w-[19px] shrink-0 place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
                          {unread}
                        </span>
                      ) : waitsReply(c) ? (
                        <span className="size-2 shrink-0 rounded-full bg-warn" title="Espera respuesta" />
                      ) : null}
                    </div>
                  </div>
                </Link>
              </li>
            )
          })
        )}
      </ul>
    </aside>
  )
}
