'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Copy, ExternalLink, Loader2, Megaphone, Send, Users } from 'lucide-react'
import { CAMPAIGN_TEMPLATES, type Audience, type CampaignTemplate } from '@/lib/templates'
import { countAudience } from '@/app/(app)/campanas/actions'
import { cn } from '@/lib/utils'

type Tpl = { id: string; name: string; language: string | null; body_text: string }
type Tag = { id: string; name: string; color: string }

const placeholders = (body: string) => {
  const n = [...body.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map((m) => Number(m[1]))
  return n.length ? Math.max(...n) : 0
}

export function CampaignStudio({ templates, tags }: { templates: Tpl[]; tags: Tag[] }) {
  const router = useRouter()
  const [kind, setKind] = useState<CampaignTemplate | null>(null)
  const [tplId, setTplId] = useState('')
  const [audType, setAudType] = useState<Audience['type']>('all')
  const [tagId, setTagId] = useState('')
  const [vars, setVars] = useState<string[]>([])
  const [name, setName] = useState('')
  const [count, setCount] = useState<number | null>(null)
  const [counting, setCounting] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)

  const tpl = templates.find((t) => t.id === tplId)
  const nVars = tpl ? placeholders(tpl.body_text) : 0
  const audience: Audience | null =
    audType === 'tag' ? (tagId ? { type: 'tag', tagId } : null) : audType === 'inactive' ? { type: 'inactive', days: 30 } : { type: 'all' }

  const preview = useMemo(() => {
    if (!tpl) return ''
    return tpl.body_text.replace(/\{\{\s*(\d+)\s*\}\}/g, (_, n) => (n === '1' ? 'Ana' : vars[Number(n) - 2] || `{{${n}}}`))
  }, [tpl, vars])

  function start(k: CampaignTemplate) {
    setKind(k)
    setAudType(k.defaultAudience)
    setTplId(templates[0]?.id ?? '')
    setName(`${k.name} · ${new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}`)
    setCount(null); setError(null); setDone(null); setVars([]); setTagId('')
  }

  async function check() {
    if (!audience) return setError('Elige una etiqueta.')
    setCounting(true); setError(null)
    setCount(await countAudience(audience))
    setCounting(false)
  }

  async function send() {
    if (!audience || !tpl || count === null) return
    setSending(true); setError(null)
    const res = await fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, templateId: tpl.id, audience, variables: vars, expectedCount: count }),
    })
    const j = await res.json().catch(() => ({}))
    setSending(false)
    if (!res.ok) {
      if (typeof j.count === 'number') setCount(j.count)
      return setError(j.error || 'No se pudo enviar la campaña.')
    }
    setDone(j.total)
    router.refresh()
  }

  if (!kind) {
    return (
      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink-2">Elige una plantilla de campaña</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {CAMPAIGN_TEMPLATES.map((k) => (
            <button
              key={k.id}
              onClick={() => start(k)}
              className="flex items-start gap-3 rounded-2xl border border-line bg-panel p-4 text-left transition-colors hover:border-brand/60"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-bg text-brand-2">
                <Megaphone className="size-5" />
              </span>
              <span>
                <span className="block font-semibold">{k.name}</span>
                <span className="mt-0.5 block text-sm text-mute">{k.description}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    )
  }

  if (done !== null) {
    return (
      <section className="rounded-2xl border border-line bg-panel p-5 text-center">
        <div className="mx-auto mb-2 grid size-11 place-items-center rounded-full bg-brand-bg text-brand-2"><Check className="size-6" /></div>
        <p className="font-semibold">La campaña se está enviando a {done} personas</p>
        <p className="mt-1 text-sm text-mute">Abajo ves el avance. Puedes salir de esta pantalla; el envío sigue.</p>
        <button onClick={() => setKind(null)} className="mt-4 rounded-xl bg-panel-2 px-4 py-2 text-sm">Listo</button>
      </section>
    )
  }

  const box = 'w-full rounded-xl border border-line bg-base px-3 py-2.5 text-sm outline-none focus:border-brand'

  return (
    <section className="rounded-2xl border border-line bg-panel p-4 md:p-5">
      <button onClick={() => setKind(null)} className="mb-3 flex items-center gap-1.5 text-sm text-mute hover:text-ink">
        <ArrowLeft className="size-4" /> Plantillas
      </button>
      <h2 className="text-lg font-semibold">{kind.name}</h2>
      <p className="mb-4 text-sm text-mute">{kind.description}</p>

      {templates.length === 0 ? (
        <div className="space-y-3 rounded-xl bg-panel-2 p-4 text-sm">
          <p className="font-medium">Primero necesitas una plantilla aprobada por Meta.</p>
          <p className="text-mute">Créala en wacrm completa (Ajustes, plantillas de mensaje) con un texto como este, y vuelve cuando Meta la apruebe:</p>
          <p className="rounded-lg bg-base p-3 text-ink-2">{kind.suggestedText}</p>
          <div className="flex gap-2">
            <button
              onClick={() => { navigator.clipboard.writeText(kind.suggestedText); setCopied(true) }}
              className="flex items-center gap-1.5 rounded-lg bg-base px-3 py-1.5 text-xs"
            >
              <Copy className="size-3.5" /> {copied ? 'Copiado' : 'Copiar texto'}
            </button>
            <a href="https://wacrm.softvibes.cloud/settings" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg bg-base px-3 py-1.5 text-xs">
              Abrir Plantillas <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-[13px] text-ink-2">1. Mensaje (plantilla aprobada por Meta)</span>
              <select value={tplId} onChange={(e) => { setTplId(e.target.value); setVars([]) }} className={box}>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.language ?? 'es'})</option>
                ))}
              </select>
            </label>
            {nVars > 1 ? (
              <div className="space-y-2">
                <span className="text-[13px] text-ink-2">Datos del mensaje ({'{{1}}'} es el nombre de cada contacto)</span>
                {Array.from({ length: nVars - 1 }, (_, i) => (
                  <input
                    key={i}
                    value={vars[i] ?? ''}
                    onChange={(e) => setVars((v) => { const n = [...v]; n[i] = e.target.value; return n })}
                    placeholder={`Valor para {{${i + 2}}}`}
                    className={box}
                  />
                ))}
              </div>
            ) : null}

            <fieldset className="space-y-2">
              <legend className="mb-1 text-[13px] text-ink-2">2. ¿A quién?</legend>
              {([
                ['all', 'Todos mis contactos'],
                ['tag', 'Contactos con una etiqueta'],
                ['inactive', 'Quien no me ha escrito en 30 días'],
              ] as const).map(([v, label]) => (
                <label key={v} className={cn('flex items-center gap-2 rounded-xl border px-3 py-2 text-sm', audType === v ? 'border-brand bg-brand-bg/40' : 'border-line')}>
                  <input type="radio" name="aud" checked={audType === v} onChange={() => { setAudType(v); setCount(null) }} className="accent-[#4eac6d]" />
                  {label}
                </label>
              ))}
              {audType === 'tag' ? (
                tags.length ? (
                  <select value={tagId} onChange={(e) => { setTagId(e.target.value); setCount(null) }} className={box}>
                    <option value="">Elige una etiqueta</option>
                    {tags.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
                  </select>
                ) : (
                  <p className="text-xs text-mute">Aún no tienes etiquetas. Los flujos de esta app las crean solos.</p>
                )
              ) : null}
            </fieldset>

            <label className="block space-y-1">
              <span className="text-[13px] text-ink-2">3. Nombre de la campaña</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className={box} />
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <span className="text-[13px] text-ink-2">Así se ve</span>
              <div className="mt-1 rounded-2xl rounded-bl-md bg-panel-2 p-3 text-sm whitespace-pre-wrap">{preview}</div>
            </div>
            {count === null ? (
              <button onClick={check} disabled={counting || !audience} className="flex w-full items-center justify-center gap-2 rounded-xl bg-panel-2 py-2.5 text-sm font-medium disabled:opacity-50">
                {counting ? <Loader2 className="size-4 animate-spin" /> : <Users className="size-4" />}
                Ver a cuántas personas llega
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-warn/40 bg-[#3a3322] p-3">
                <p className="text-sm">
                  Se enviará a <b>{count}</b> {count === 1 ? 'persona' : 'personas'} desde tu número de WhatsApp. Meta cobra cada mensaje de
                  plantilla y no se puede deshacer.
                </p>
                <button
                  onClick={send}
                  disabled={sending || count === 0 || !name.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  Enviar a {count} {count === 1 ? 'persona' : 'personas'}
                </button>
              </div>
            )}
            {error ? <p className="text-[13px] text-danger">{error}</p> : null}
          </div>
        </div>
      )}
    </section>
  )
}
