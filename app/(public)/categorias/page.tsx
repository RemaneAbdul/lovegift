import type { Metadata } from 'next'
import { CategoryGrid } from '@/components/marketing/category-grid'
import { PageHero } from '@/components/marketing/section-heading'
import { categories } from '@/config/categories'

export const metadata: Metadata = {
  title: 'Categorias',
  description: 'Presentes digitais para namoro, aniversário, casamento, pedido, família, amizade e datas especiais.',
}

export default function CategoriesPage() {
  return (
    <>
      <PageHero eyebrow="Categorias" title="Um presente para cada sentimento" description="Escolhe a ocasião e descobre os modelos pensados para ela." />
      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <CategoryGrid items={categories} />
      </section>
    </>
  )
}
