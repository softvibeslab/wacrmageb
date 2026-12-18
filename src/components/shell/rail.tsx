'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MessageSquareText } from 'lucide-react'
import { cn, initials } from '@/lib/utils'
import { NAV, SETTINGS, type NavItem } from './nav'

function RailLink({ item, badge }: { item: NavItem; badge?: number }) {
  const path = usePathname()
  const active = path === item.href || path.startsWith(item.href + '/')
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex w-[68px] flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium transition-colors',
        active ? 'bg-brand-bg text-brand-2' : 'text-mute-2 hover:bg-panel-2 hover:text-ink'
      )}
    >
      <Icon className="size-[22px]" strokeWidth={1.8} />
      <span className="leading-none">{item.label}</span>
      {badge ? (
        <span className="absolute top-1 right-2.5 grid min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
      {item.soon ? <span className="sr-only">(próximamente)</span> : null}
    </Link>
  )
}

export function Rail({ unread, userName }: { unread: number; userName: string }) {
  return (
    <nav
      aria-label="Menú principal"
      className="hidden h-full w-[84px] shrink-0 flex-col items-center border-r border-line bg-rail py-3 md:flex"
    >
      <Link href="/hoy" className="mb-3 grid size-11 place-items-center rounded-xl bg-brand text-white" aria-label="wacrm">
        <MessageSquareText className="size-6" strokeWidth={2} />
      </Link>
      <div className="flex w-full flex-1 flex-col items-center gap-3 overflow-y-auto">
        {NAV.map((group) => (
          <div key={group.label} className="flex flex-col items-center gap-1">
            <span className="mb-0.5 text-[9px] font-semibold tracking-[0.12em] text-mute-2/70 uppercase">
              {group.label}
            </span>
            {group.items.map((item) => (
              <RailLink key={item.href} item={item} badge={item.href === '/chats' ? unread : undefined} />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-col items-center gap-2">
        <RailLink item={SETTINGS} />
        <div
          title={userName}
          className="grid size-10 place-items-center rounded-full bg-panel-2 text-xs font-semibold text-ink-2"
        >
          {initials(userName)}
        </div>
      </div>
    </nav>
  )
}
