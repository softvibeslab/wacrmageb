import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/supabase/server'
import { Thread, type Message } from '@/components/chats/thread'
import { ContactPanel } from '@/components/chats/contact-panel'
import type { Conversation } from '@/lib/data'

export const dynamic = 'force-dynamic'

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await requireUser()

  const { data: conv } = await supabase
    .from('conversations')
    .select('id,status,unread_count,last_message_text,last_message_at,last_inbound_at,contact:contacts(id,name,phone,email,company)')
    .eq('id', id)
    .maybeSingle()
  if (!conv) notFound()
  const conversation = conv as unknown as Conversation
  const contactId = conversation.contact?.id

  const [{ data: msgs }, { data: tags }, { data: deals }, { data: notes }, { data: stages }] = await Promise.all([
    supabase
      .from('messages')
      .select('id,sender_type,content_type,content_text,media_url,template_name,status,created_at')
      .eq('conversation_id', id)
      .order('created_at', { ascending: false })
      .limit(80),
    contactId
      ? supabase.from('contact_tags').select('tag:tags(id,name,color)').eq('contact_id', contactId)
      : Promise.resolve({ data: [] }),
    contactId
      ? supabase
          .from('deals')
          .select('id,title,value,currency,status,stage_id,expected_close_date')
          .eq('contact_id', contactId)
          .order('updated_at', { ascending: false })
          .limit(3)
      : Promise.resolve({ data: [] }),
    contactId
      ? supabase.from('contact_notes').select('id,note_text,created_at').eq('contact_id', contactId).order('created_at', { ascending: false }).limit(5)
      : Promise.resolve({ data: [] }),
    supabase.from('pipeline_stages').select('id,name,color'),
  ])

  // Al abrir el chat se marca como leído, igual que en wacrm.
  if ((conversation.unread_count ?? 0) > 0) {
    await supabase.from('conversations').update({ unread_count: 0 }).eq('id', id)
  }

  return (
    <div className="flex h-full">
      <Thread
        conversation={conversation}
        initialMessages={((msgs ?? []) as Message[]).reverse()}
      />
      <ContactPanel
        contact={conversation.contact}
        tags={((tags ?? []) as unknown as { tag: { id: string; name: string; color: string } | null }[])
          .map((t) => t.tag)
          .filter(Boolean) as { id: string; name: string; color: string }[]}
        deals={(deals ?? []) as { id: string; title: string; value: number; currency: string | null; status: string | null; stage_id: string; expected_close_date: string | null }[]}
        notes={(notes ?? []) as { id: string; note_text: string; created_at: string }[]}
        stages={(stages ?? []) as { id: string; name: string; color: string }[]}
      />
    </div>
  )
}
