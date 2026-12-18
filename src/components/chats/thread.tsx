'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, Clock, FileText, Loader2, SendHorizontal, Sparkles, TriangleAlert, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn, displayName, windowHoursLeft } from '@/lib/utils'
import { Avatar } from '@/components/ui/page'
import type { Conversation } from '@/lib/data'

export type Message = {
  id: string
  sender_type: 'customer' | 'agent' | 'bot'
  content_type: string
  content_text: string | null
  media_url: string | null
  template_name: string | null
  status: string
  created_at: string
}

const TZ = 'America/Cancun'

function dayLabel(iso: string) {
  const d = new Date(iso)
  const key = (x: Date) => x.toLocaleDateString('es-MX', { timeZone: TZ })
  const today = new Date()
  const yesterday = new Date(Date.now() - 86_400_000)
  if (key(d) === key(today)) return 'Hoy'
  if (key(d) === key(yesterday)) return 'Ayer'
  return d.toLocaleDateString('es-MX', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' })
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'read') return <CheckCheck className="size-3.5 text-[#7cc4f5]" />
  if (status === 'delivered') return <CheckCheck className="size-3.5" />
  if (status === 'sent') return <Check className="size-3.5" />
  if (status === 'failed') return <TriangleAlert className="size-3.5 text-danger" />
  return <Clock className="size-3.5" />
}

export function Thread({ conversation, initialMessages }: { conversation: Conversation; initialMessages: Message[] }) {
  const [messages, setMessages] = useState(initialMessages)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const [suggesting, setSuggesting] = useState(false)
  const bottom = useRef<HTMLDivElement>(null)
  const name = displayName(conversation.contact)
  const hoursLeft = windowHoursLeft(conversation.last_inbound_at)
  const windowOpen = hoursLeft !== null && hoursLeft > 0

  useEffect(() => setMessages(initialMessages), [initialMessages])

  useEffect(() => {
    const sb = createClient()
    const ch = sb
      .channel(`thread-${conversation.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversation.id}` },
        (payload) => {
          const row = payload.new as Message
          if (!row?.id) return
          setMessages((prev) => {
            const i = prev.findIndex((m) => m.id === row.id)
            if (i === -1) return [...prev, row]
            const next = prev.slice()
            next[i] = { ...prev[i], ...row }
            return next
          })
        }
      )
      .subscribe()
    return () => {
      sb.removeChannel(ch)
    }
  }, [conversation.id])

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  async function send() {
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    setError(null)
    const res = await fetch('/api/send', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ conversation_id: conversation.id, content_text: body }),
    })
    setSending(false)
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      setError(j.error || 'No se pudo enviar. Revisa la conexión de WhatsApp.')
      return
    }
    setText('')
    setSuggestion(null)
  }

  async function askAgent() {
    setSuggesting(true)
    setError(null)
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'suggest', conversation_id: conversation.id }),
    })
    setSuggesting(false)
    const j = await res.json().catch(() => ({}))
    if (!res.ok || !j.reply) {
      setError(j.error || 'El agente no respondió.')
      return
    }
    setSuggestion(j.reply)
  }

  let lastDay = ''

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col bg-base">
      <header className="flex items-center gap-3 border-b border-line bg-panel px-3 py-2.5 md:px-5">
        <Link href="/chats" className="rounded-lg p-1.5 text-mute hover:bg-panel-2 md:hidden" aria-label="Volver a chats">
          <ArrowLeft className="size-5" />
        </Link>
        <Avatar name={name} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{name}</p>
          <p className={cn('truncate text-xs', windowOpen ? 'text-brand-2' : 'text-mute')}>
            {windowOpen
              ? `Ventana de 24 h abierta · quedan ${hoursLeft} h`
              : 'Ventana de 24 h cerrada: solo plantillas aprobadas de Meta'}
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-4 md:px-8">
        <div className="mx-auto flex max-w-3xl flex-col gap-1.5">
          {messages.map((m) => {
            const day = dayLabel(m.created_at)
            const showDay = day !== lastDay
            lastDay = day
            const mine = m.sender_type !== 'customer'
            return (
              <div key={m.id} className="contents">
                {showDay ? (
                  <div className="my-3 self-center rounded-full bg-panel px-3 py-1 text-[11px] text-mute first-letter:uppercase">{day}</div>
                ) : null}
                <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[82%] rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed md:max-w-[70%]',
                      mine ? 'rounded-br-md bg-brand-bg text-[#e4f5ea]' : 'rounded-bl-md bg-panel text-ink'
                    )}
                  >
                    {m.content_type === 'template' ? (
                      <p className="mb-1 flex items-center gap-1 text-[11px] text-brand-3/80"><FileText className="size-3" /> Plantilla {m.template_name}</p>
                    ) : null}
                    {m.media_url && m.content_type === 'image' ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.media_url} alt="" className="mb-1 max-h-72 rounded-xl" />
                    ) : null}
                    {m.media_url && m.content_type !== 'image' ? (
                      <a href={m.media_url} target="_blank" rel="noreferrer" className="mb-1 block text-[13px] underline">
                        Abrir archivo
                      </a>
                    ) : null}
                    {m.content_text ? <p className="whitespace-pre-wrap break-words">{m.content_text}</p> : null}
                    <div className={cn('mt-0.5 flex items-center justify-end gap-1 text-[10px]', mine ? 'text-brand-3/70' : 'text-mute-2')}>
                      {new Date(m.created_at).toLocaleTimeString('es-MX', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })}
                      {mine ? <StatusIcon status={m.status} /> : null}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          {suggestion ? (
            <div className="mt-3 rounded-2xl border border-dashed border-brand/60 bg-panel p-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-2">
                  <Sparkles className="size-3.5" /> Sugerencia del agente
                </span>
                <button onClick={() => setSuggestion(null)} className="rounded p-0.5 text-mute hover:text-ink" aria-label="Descartar sugerencia">
                  <X className="size-4" />
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm text-ink-2">{suggestion}</p>
              <div className="mt-2.5 flex gap-2">
                <button onClick={() => setText(suggestion)} className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white">
                  Usar en el mensaje
                </button>
                <button onClick={askAgent} disabled={suggesting} className="rounded-lg bg-panel-2 px-3 py-1.5 text-xs font-medium text-ink-2">
                  Otra opción
                </button>
              </div>
            </div>
          ) : null}
          <div ref={bottom} />
        </div>
      </div>

      <footer className="border-t border-line bg-panel px-3 py-2.5 md:px-5">
        {error ? <p className="mb-2 text-[13px] text-danger">{error}</p> : null}
        <div className="mb-2 flex gap-1.5 overflow-x-auto">
          <button
            onClick={askAgent}
            disabled={suggesting}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-bg px-3 py-1 text-xs font-medium text-brand-3 disabled:opacity-60"
          >
            {suggesting ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
            Pedir respuesta al agente
          </button>
        </div>
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(min-width: 768px)').matches) {
                e.preventDefault()
                send()
              }
            }}
            rows={1}
            disabled={!windowOpen}
            placeholder={windowOpen ? 'Escribe un mensaje' : 'La ventana de 24 h está cerrada'}
            className="max-h-40 min-h-[42px] flex-1 resize-none rounded-xl bg-base px-3.5 py-2.5 text-sm outline-none placeholder:text-mute-2 disabled:opacity-60"
          />
          <button
            onClick={send}
            disabled={!text.trim() || sending || !windowOpen}
            className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-brand text-white disabled:opacity-40"
            aria-label="Enviar"
          >
            {sending ? <Loader2 className="size-5 animate-spin" /> : <SendHorizontal className="size-5" />}
          </button>
        </div>
      </footer>
    </section>
  )
}
