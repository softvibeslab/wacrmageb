import { AgentChat } from '@/components/agent/agent-chat'

export const metadata = { title: 'Agente' }

export default async function AgentePage({ searchParams }: { searchParams: Promise<{ sobre?: string }> }) {
  const { sobre } = await searchParams
  return <AgentChat about={sobre} />
}
