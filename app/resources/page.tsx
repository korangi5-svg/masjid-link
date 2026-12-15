import type { Metadata } from 'next'
import { PageHeader } from '@/components/site/page-header'
import { getResourceCategories } from '@/lib/services/resources'
import { ResourceLibrary } from './resource-library'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Islamic Resources',
  description: 'Helpful guides to the Quran, Hadith, Dua, Islamic articles, and educational resources.',
}

const mediaResources = [
  {
    title: 'Islam Begins and Ends with the Shahadah',
    format: 'Video',
    publisher: 'Yaqeen Institute',
    description: 'A short introduction to the Islamic testimony of faith.',
    href: 'https://www.youtube.com/watch?v=efo38CNKjP8',
    action: 'Watch on YouTube',
  },
  {
    title: 'Accepting Islam',
    format: 'PDF guide',
    publisher: 'Cambridge Central Mosque',
    description: 'A guide to the Shahada and early steps for new Muslims, including what to expect at Cambridge Central Mosque.',
    href: 'https://cambridgecentralmosque.org/wp-content/uploads/2021/11/CCM-Shahada-Preparation-Document.pdf',
    action: 'Open PDF',
  },
  {
    title: 'Yaqeen Institute',
    format: 'YouTube channel',
    publisher: 'Yaqeen Institute',
    description: 'Videos on the Quran, Islamic faith, and the life of the Prophet Muhammad.',
    href: 'https://www.youtube.com/@yaqeeninstituteofficial',
    action: 'Open YouTube channel',
  },
  {
    title: 'Nouman Ali Khan — Bayyinah',
    format: 'YouTube channel',
    publisher: 'Bayyinah',
    description: 'Quran reflections and lessons on understanding Quranic Arabic.',
    href: 'https://www.youtube.com/@bayyinah',
    action: 'Open YouTube channel',
  },
  {
    title: 'Exploring Islam worksheet',
    format: 'PDF worksheet',
    publisher: 'Connect to Masjid',
    description: 'A printable page to record what you learn, questions to ask, and your next step.',
    href: '/learning-library/exploring-islam.pdf',
    action: 'Open PDF',
  },
  {
    title: 'Exploring Islam worksheet',
    format: 'Word document',
    publisher: 'Connect to Masjid',
    description: 'An editable worksheet for keeping your notes and making a personal learning plan.',
    href: '/learning-library/exploring-islam.docx',
    action: 'Download Word document',
    download: true,
  },
]

export default async function ResourcesPage() {
  const categories = await getResourceCategories()

  return (
    <>
      <PageHeader
        eyebrow="Learn"
        title="Islamic resources"
        description="Trusted places to read, listen, and learn — for new Muslims, families, and lifelong students of knowledge."
      />
      <section aria-labelledby="media-resources-title" className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <h2 id="media-resources-title" className="text-2xl font-bold text-navy">Videos and downloads</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {mediaResources.map((resource) => (
            <article key={resource.href} className="flex flex-col rounded-xl border border-border bg-white p-5">
              <p className="text-sm font-semibold text-teal-dark">{resource.format} · {resource.publisher}</p>
              <h3 className="mt-2 text-lg font-bold text-navy">{resource.title}</h3>
              <p className="mb-4 mt-2 text-muted-foreground">{resource.description}</p>
              <a href={resource.href} download={resource.download} target={resource.download ? undefined : '_blank'} rel={resource.download ? undefined : 'noopener noreferrer'} className="mt-auto self-start rounded-full bg-navy px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy">
                {resource.action}
              </a>
            </article>
          ))}
        </div>
      </section>
      <ResourceLibrary categories={categories} />
    </>
  )
}
