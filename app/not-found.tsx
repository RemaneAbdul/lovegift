import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="font-serif text-7xl text-accent italic">404</p>
      <h1 className="font-serif text-4xl font-semibold text-primary">Esta página perdeu-se pelo caminho</h1>
      <p className="max-w-md leading-relaxed text-muted-foreground">O link pode estar incorrecto ou o presente pode ter sido desactivado.</p>
      <Button className="h-11 rounded-full px-5" render={<Link href="/" />} nativeButton={false}>
        Voltar ao início
      </Button>
    </main>
  )
}
