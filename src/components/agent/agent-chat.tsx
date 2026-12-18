'use client'

import { useEffect, useRef, useState } from 'react'
import { Bot, Loader2, RotateCcw, SendHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

type Msg = { role: 'user' | 'assistant'; content: string }
const KEY = 'wacrm-agent-history'

const STARTERS = [
  '¿Quién me escribió y no le he contestado?',
  '¿Cómo va el pipeline?',
  'Hazme el resumen del día',
  '¿Qué negocios cierran esta semana?',
]

export function AgentChat({ about }: { about?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || '[]') as Msg[]
      setMsgs(saved)
    } catch {}
    if (about) setText(`¿Qué sabemos de ${about} y qué me recomiendas hacer?`)
  }, [about])

  useEffect(() => {
    sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30)))
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [msgs])

  async function ask(question: string) {
    const q = question.trim()
    if (!q || busy) return
    const next = [...msgs, { role: 'user' as const, content: q }]
    setMsgs(next)
    setText('')
    setBusy(true)
    setError(null)
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'chat', messages: next }),
    })
    const j = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok || !j.reply) {
      setError(j.error || 'El agente no respondió.')
      return
    }
    setMsgs([...next, { role: 'assistant', content: j.reply }])
  }

  return (
    <section className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-panel px-4 py-3 md:px-6">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-bg text-brand-2">
          <Bot className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-semibold">Agente</h1>
          <p className="text-xs text-mute">Hermes · solo lectura, no manda mensajes</p>
        </div>
        {msgs.length ? (
          <button onClick={() => setMsgs([])} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-mute hover:bg-panel-2" aria-label="Nueva conversación">
            <RotateCcw className="size-3.5" /> Nueva
          </button>
        ) : null}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 md:px-8">
        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          {msgs.length === 0 ? (
            <div className="mt-8 text-center">
              <p className="text-lg font-semibold">Pregúntale a tu CRM</p>
              <p className="mt-1 text-sm text-mute">Lee tus chats, contactos y pipeline para responderte.</p>
            </div>
          ) : null}
          {msgs.map((m, i) => (
            <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[88%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap md:max-w-[75%]',
                  m.role === 'user' ? 'rounded-br-md bg-brand-bg text-[#e4f5ea]' : 'rounded-bl-md bg-panel text-ink'
                )}
              >
                {m.content}
              </div>
            </div>
          ))}
          {busy ? (
            <div className="flex items-center gap-2 text-sm text-mute">
              <Loader2 className="size-4 animate-spin" /> Revisando tu CRM…
            </div>
          ) : null}
          {error ? <p className="text-[13px] text-danger">{error}</p> : null}
          <div ref={bottom} />
        </div>
      </div>

      <footer className="border-t border-line bg-panel px-4 py-3 md:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="mb-2 flex gap-1.5 overflow-x-auto">
            {STARTERS.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                disabled={busy}
                className="shrink-0 rounded-full bg-panel-2 px-3 py-1 text-xs text-ink-2 hover:text-ink disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(min-width: 768px)').matches) {
                  e.preventDefault()
                  ask(text)
                }
              }}
              rows={1}
              placeholder="Pregúntale a tu CRM…"
              className="max-h-40 min-h-[44px] flex-1 resize-none rounded-xl bg-base px-3.5 py-2.5 text-sm outline-none placeholder:text-mute-2"
            />
            <button
              onClick={() => ask(text)}
              disabled={!text.trim() || busy}
              className="grid size-[44px] shrink-0 place-items-center rounded-xl bg-brand text-white disabled:opacity-40"
              aria-label="Preguntar"
            >
              <SendHorizontal className="size-5" />
            </button>
          </div>
        </div>
      </footer>
    </section>
  )
}
