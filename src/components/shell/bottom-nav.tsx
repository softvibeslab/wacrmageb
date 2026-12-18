'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { MoreHorizontal, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ALL_ITEMS, MOBILE_PRIMARY, NAV, SETTINGS } from './nav'

export function BottomNav({ unread }: { unread: number }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const primary = MOBILE_PRIMARY.map((h) => ALL_ITEMS.find((i) => i.href === h)!)
  const inMore = !MOBILE_PRIMARY.some((h) => path.startsWith(h))

  return (
    <>
      <nav
        aria-label="Menú principal"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-rail md:hidden"
      >
        <div className="grid grid-cols-5">
          {primary.map((item) => {
            const active = path.startsWith(item.href)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium',
                  active ? 'text-brand-2' : 'text-mute-2'
                )}
              >
                <Icon className="size-[22px]" strokeWidth={1.8} />
                {item.label}
                {item.href === '/chats' && unread > 0 ? (
                  <span className="absolute top-1.5 left-1/2 ml-2 grid min-w-[17px] place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
                    {unread > 99 ? '99+' : unread}
                  </span>
                ) : null}
              </Link>
            )
          })}
          <button
            onClick={() => setOpen(true)}
            className={cn(
              'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium',
              inMore ? 'text-brand-2' : 'text-mute-2'
            )}
          >
            <MoreHorizontal className="size-[22px]" strokeWidth={1.8} />
            Más
          </button>
        </div>
      </nav>

      {open ? (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Más secciones">
          <button className="absolute inset-0 bg-black/50" aria-label="Cerrar" onClick={() => setOpen(false)} />
          <div className="safe-bottom absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line bg-panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold">Todas las secciones</span>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-mute hover:bg-panel-2" aria-label="Cerrar">
                <X className="size-5" />
              </button>
            </div>
            {[...NAV, { label: 'Cuenta', items: [SETTINGS] }].map((group) => (
              <div key={group.label} className="mb-3">
                <div className="mb-1.5 text-[10px] font-semibold tracking-[0.12em] text-mute-2 uppercase">{group.label}</div>
                <div className="grid grid-cols-4 gap-2">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const active = path.startsWith(item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          'flex flex-col items-center gap-1.5 rounded-xl py-3 text-[11px] font-medium',
                          active ? 'bg-brand-bg text-brand-2' : 'bg-panel-2 text-ink-2'
                        )}
                      >
                        <Icon className="size-5" strokeWidth={1.8} />
                        {item.label}
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </>
  )
}
