import { cn } from '@/lib/utils'

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('h-full overflow-y-auto', className)}>{children}</div>
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-base/95 px-4 py-3.5 backdrop-blur md:px-6">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold">{title}</h1>
        {subtitle ? <p className="truncate text-[13px] text-mute">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-line bg-panel p-4', className)}>{children}</section>
}

export function CardTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold text-ink">{children}</h2>
      {right}
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon?: React.ReactNode; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon ? <div className="mb-1 grid size-12 place-items-center rounded-2xl bg-panel-2 text-mute">{icon}</div> : null}
      <p className="font-medium">{title}</p>
      {text ? <p className="max-w-sm text-sm text-mute">{text}</p> : null}
      {action}
    </div>
  )
}

export function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' }) {
  const tones = {
    neutral: 'bg-panel-2 text-ink-2',
    good: 'bg-brand-bg text-brand-3',
    warn: 'bg-[#4a3d22] text-[#f1cf85]',
    bad: 'bg-[#4a2a28] text-[#f3a49e]',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const parts = name.trim().split(/\s+/)
  const text = ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase()
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white"
      style={{ width: size, height: size, background: `hsl(${hue} 32% 38%)` }}
      aria-hidden
    >
      {text}
    </div>
  )
}

export function Btn({
  children,
  variant = 'ghost',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' }) {
  const v = {
    primary: 'bg-brand text-white hover:bg-[#45995f]',
    soft: 'bg-panel-2 text-ink hover:bg-[#3e3e3e]',
    ghost: 'text-ink-2 hover:bg-panel-2',
  }
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50',
        v[variant],
        className
      )}
    >
      {children}
    </button>
  )
}
