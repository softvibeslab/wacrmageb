import { MessageCircle } from 'lucide-react'
import { Empty } from '@/components/ui/page'

export const metadata = { title: 'Chats' }

export default function ChatsIndex() {
  return (
    <div className="hidden h-full items-center justify-center md:flex">
      <Empty icon={<MessageCircle className="size-6" />} title="Elige un chat" text="Abre una conversación de la lista para leerla y contestar." />
    </div>
  )
}
