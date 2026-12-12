import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

export const metadata: Metadata = {
  title: { absolute: 'Connect to God' },
  description: 'A place to pause, pray, listen to the Qur’an, and build a daily practice of Islamic learning and reflection.',
}

const practices = [
  { title: 'Make time to pray', text: 'Find your local prayer times and plan a visit to a nearby masjid.', href: '/masjids', label: 'Find prayer times' },
  { title: 'Listen to the Qur’an', text: 'Set aside a few quiet minutes to listen and reflect.', href: '/quran-radio', label: 'Open Quran Radio' },
  { title: 'Learn a little each day', text: 'Explore a verse, a hadith, a dua, and one small action in today’s lesson.', href: '/daily-learning', label: 'Read today’s lesson' },
]

export default function ConnectToGodPage() {
  return (
    <div className="bg-[#f5f7f3] text-[#19372f]">
      <section aria-labelledby="connect-to-god-title" className="relative isolate flex min-h-[31rem] items-center overflow-hidden bg-[#102b25] text-white">
        <Image src="/images/hero-mosque.png" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[64%_center]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-[#102b25] via-[#102b25]/90 to-[#102b25]/55" />
        <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:px-10">
          <h1 id="connect-to-god-title" className="max-w-3xl font-serif text-5xl leading-tight tracking-tight sm:text-7xl">Connect to God</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#edf5e9]">Make space for prayer, Qur’an, and reflection in everyday life.</p>
          <a href="#daily-practice" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-[#d9ebcc] px-6 font-semibold text-[#102b25] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Explore daily practices</a>
        </div>
      </section>
      <section id="daily-practice" aria-labelledby="practices-title" className="mx-auto max-w-6xl scroll-mt-8 px-6 py-14 sm:px-10 sm:py-20">
        <h2 id="practices-title" className="font-serif text-3xl sm:text-4xl">Start with one small step</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {practices.map((practice) => (
            <article key={practice.href} className="flex flex-col rounded-2xl border border-[#cbd9cc] bg-white p-6">
              <h3 className="font-serif text-2xl">{practice.title}</h3>
              <p className="mb-6 mt-3 leading-relaxed text-[#41574e]">{practice.text}</p>
              <Link href={practice.href} className="mt-auto self-start font-semibold text-[#1a6050] underline decoration-[#9bab9c] underline-offset-4 hover:decoration-current">{practice.label}</Link>
            </article>
          ))}
        </div>
        <aside className="mt-10 rounded-2xl bg-[#e3ece0] p-7 sm:p-10" aria-labelledby="reflection-title">
          <h2 id="reflection-title" className="font-serif text-3xl">A moment to reflect</h2>
          <p className="mt-4 max-w-2xl leading-relaxed">What is one thing you are grateful for today? Take a quiet moment to thank God for it, then think of one way to share that blessing with someone else.</p>
          <Link href="/resources#dua" className="mt-5 inline-block font-semibold text-[#1a6050] underline underline-offset-4">Explore duas</Link>
        </aside>
      </section>
    </div>
  )
}
