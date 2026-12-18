import { requireUser } from '@/lib/supabase/server'
import { listConversations } from '@/lib/data'
import { ChatList } from '@/components/chats/chat-list'

export const dynamic = 'force-dynamic'

export default async function ChatsLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireUser()
  const conversations = await listConversations(supabase, 300)
  return (
    <div className="flex h-full">
      <ChatList initial={conversations} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
