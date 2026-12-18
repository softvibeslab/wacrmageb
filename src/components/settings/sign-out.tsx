'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Btn } from '@/components/ui/page'

export function SignOut() {
  const router = useRouter()
  return (
    <Btn
      variant="soft"
      onClick={async () => {
        await createClient().auth.signOut()
        router.replace('/login')
        router.refresh()
      }}
    >
      <LogOut className="size-4" /> Cerrar sesión
    </Btn>
  )
}
