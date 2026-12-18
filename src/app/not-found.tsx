import Link from 'next/link'
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="text-lg font-semibold">No encontré esa página</p>
        <Link href="/hoy" className="mt-3 inline-block text-sm text-brand-2 hover:underline">Volver a Hoy</Link>
      </div>
    </main>
  )
}
