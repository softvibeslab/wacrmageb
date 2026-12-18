'use client'

import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Btn } from '@/components/ui/page'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

export function InstallApp() {
  const [evt, setEvt] = useState<BIPEvent | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    setInstalled(window.matchMedia('(display-mode: standalone)').matches)
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvt(e as BIPEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  if (installed) return <p className="text-sm text-brand-2">Ya la tienes instalada en este dispositivo.</p>
  if (evt)
    return (
      <Btn variant="primary" onClick={() => evt.prompt()}>
        <Download className="size-4" /> Instalar wacrm
      </Btn>
    )
  return (
    <p className="text-sm text-mute">
      En Android abre el menú de Chrome y toca <b className="text-ink-2">Instalar app</b>. En iPhone, toca Compartir y luego{' '}
      <b className="text-ink-2">Agregar a inicio</b>.
    </p>
  )
}
