import Link from 'next/link'
import { Bot, KanbanSquare, Mail, Phone, StickyNote, Tag } from 'lucide-react'
import { Avatar } from '@/components/ui/page'
import { displayName, money } from '@/lib/utils'
import type { Contact } from '@/lib/data'

type Deal = { id: string; title: string; value: number; currency: string | null; status: string | null; stage_id: string; expected_close_date: string | null }

export function ContactPanel({
  contact,
  tags,
  deals,
  notes,
  stages,
}: {
  contact: Contact | null
  tags: { id: string; name: string; color: string }[]
  deals: Deal[]
  notes: { id: string; note_text: string; created_at: string }[]
  stages: { id: string; name: string; color: string }[]
}) {
  if (!contact) return null
  const name = displayName(contact)
  const wacrm = process.env.WACRM_URL ?? 'https://wacrm.softvibes.cloud'

  return (
    <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-l border-line bg-panel p-4 xl:block">
      <div className="flex flex-col items-center gap-2 pb-4 text-center">
        <Avatar name={name} size={64} />
        <p className="font-semibold">{name}</p>
        {contact.company ? <p className="text-[13px] text-mute">{contact.company}</p> : null}
      </div>

      <div className="space-y-1.5 border-t border-line py-3 text-[13px]">
        <p className="flex items-center gap-2 text-ink-2"><Phone className="size-4 text-mute-2" /> {contact.phone}</p>
        {contact.email ? <p className="flex items-center gap-2 text-ink-2"><Mail className="size-4 text-mute-2" /> {contact.email}</p> : null}
      </div>

      <Section icon={<Tag className="size-4" />} title="Etiquetas">
        {tags.length === 0 ? (
          <p className="text-[13px] text-mute">Sin etiquetas</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span key={t.id} className="rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: `${t.color}33`, color: t.color }}>
                {t.name}
              </span>
            ))}
          </div>
        )}
      </Section>

      <Section icon={<KanbanSquare className="size-4" />} title="Pipeline">
        {deals.length === 0 ? (
          <p className="text-[13px] text-mute">Sin negocios con este contacto</p>
        ) : (
          <div className="space-y-2">
            {deals.map((d) => {
              const stage = stages.find((s) => s.id === d.stage_id)
              return (
                <Link key={d.id} href="/pipeline" className="block rounded-xl bg-panel-2 p-3 hover:bg-[#3c3c3c]">
                  <p className="truncate text-sm font-medium">{d.title}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-mute">
                    <span className="size-2 rounded-full" style={{ background: stage?.color ?? '#888' }} />
                    {stage?.name ?? 'Etapa'} · {money(d.value, d.currency ?? 'MXN')}
                  </p>
                </Link>
              )
            })}
          </div>
        )}
      </Section>

      <Section icon={<StickyNote className="size-4" />} title="Notas">
        {notes.length === 0 ? (
          <p className="text-[13px] text-mute">Sin notas</p>
        ) : (
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className="rounded-xl bg-panel-2 p-2.5 text-[13px] text-ink-2">{n.note_text}</li>
            ))}
          </ul>
        )}
      </Section>

      <Link
        href={`/agente?sobre=${encodeURIComponent(name)}`}
        className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-brand-bg px-3 py-2.5 text-sm font-medium text-brand-3"
      >
        <Bot className="size-4" /> Preguntarle al agente sobre {name.split(' ')[0]}
      </Link>
      <a href={`${wacrm}/contacts`} target="_blank" rel="noreferrer" className="mt-2 block text-center text-xs text-mute hover:text-ink">
        Editar contacto en wacrm completa
      </a>
    </aside>
  )
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-3">
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-mute uppercase">
        {icon} {title}
      </p>
      {children}
    </div>
  )
}
