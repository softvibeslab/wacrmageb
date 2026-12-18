import { Rail } from '@/components/shell/rail'
import { BottomNav } from '@/components/shell/bottom-nav'
import { requireUser } from '@/lib/supabase/server'
import { getProfile, unreadTotal } from '@/lib/data'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser()
  const [profile, unread] = await Promise.all([getProfile(supabase, user.id), unreadTotal(supabase)])
  const name = profile?.full_name || user.email || 'Tú'

  return (
    <div className="flex h-dvh overflow-hidden">
      <Rail unread={unread} userName={name} />
      <main className="min-w-0 flex-1 overflow-hidden pb-[64px] md:pb-0">{children}</main>
      <BottomNav unread={unread} />
    </div>
  )
}
