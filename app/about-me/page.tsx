import type { Metadata } from 'next'
import Image from 'next/image'
import './portfolio.css'

export const metadata: Metadata = {
  title: 'About Me | Web & AI Portfolio',
  description: 'Explore Mohammad Arif Ul Huda Khan’s website, AI assistant, and automation projects, and get in touch about your own project.',
}

export default function AboutMePage() {
  return (
    <div className="creator-portfolio">
      <header className="site-header" id="portfolio-top"><div className="wrap header-inner">
        <a className="brand" href="#portfolio-top"><span className="monogram" aria-hidden="true">AK</span><span>Mohammad Arif Ul Huda Khan</span></a>
        <nav aria-label="Portfolio"><a href="#projects">Projects</a><a href="#showreel">Video</a><a href="#services">Services</a><a href="#contact">Contact</a></nav>
      </div></header>
      <div>
        <section className="wrap hero" aria-labelledby="intro-title">
          <div>
            <p className="eyebrow">Independent developer · Toronto, Canada</p>
            <h1 id="intro-title">Websites and AI that make work easier.</h1>
            <p className="intro">I’m Mohammad Arif Ul Huda Khan, creator of Connect to Masjid. I build websites, AI assistants, and workflow automations for independent professionals, small businesses, and community organizations.</p>
            <div className="actions"><a className="button" href="#contact">Discuss your project <span aria-hidden="true">↗</span></a><a className="button secondary" href="#projects">See my work</a></div>
          </div>
          <Image src="/portfolio/toronto-studio.jpg" width={1200} height={800} alt="Illustration of a laptop displaying a community web app in a Toronto studio" priority />
        </section>
        <div className="band"><div className="wrap"><span>Responsive websites</span><i aria-hidden="true">✦</i><span>Voice and chat assistants</span><i aria-hidden="true">✦</i><span>Workflow automation</span><i aria-hidden="true">✦</i><span>Supabase and Google sign-in</span></div></div>
        <section className="wrap section" id="projects" aria-labelledby="projects-title">
          <div className="section-head"><h2 id="projects-title">Selected projects</h2><p>Examples of what I build for communities and everyday work.</p></div>
          <div className="grid">
            <article className="card"><div className="visual" aria-hidden="true"><div className="screen"><b>Connect to Masjid</b><div><span>Find a masjid or prayer time</span><span>Explore community events</span><span>Ask Mohammad Arif Khan</span></div></div></div>
              <div className="card-body"><div className="type">Community platform · Web &amp; AI</div><h3>Connect to Masjid</h3><p>A masjid directory with prayer times, events, learning resources, and a site guide that can read replies aloud. Visitors can sign in with Google.</p><a href="https://masjid-link.vercel.app/">Visit live site <span aria-hidden="true">↗</span></a></div>
            </article>
            <article className="card"><div className="visual learning" aria-hidden="true"><div className="screen"><b>Connect to God</b><div><span>Explore an introduction to Islam</span><span>Watch and read at your pace</span><span>Find community support</span></div></div></div>
              <div className="card-body"><div className="type">Educational website</div><h3>Connect to God</h3><p>A separate beginner-friendly website designed for people curious about Islam and new Muslims looking for learning resources and community support.</p></div>
            </article>
            <article className="card"><div className="visual desktop" aria-hidden="true"><div className="screen"><b>Windows Laptop Assistant</b><div><span>Open Outlook</span><span>Find a document</span><span>Read replies aloud</span></div></div></div>
              <div className="card-body"><div className="type">Desktop assistant · Voice &amp; text</div><h3>Laptop Assistant</h3><p>A Windows assistant designed to open apps and email, find files, and read responses aloud. It accepts spoken and typed requests.</p></div>
            </article>
          </div>
        </section>
        <section className="film" id="showreel" aria-labelledby="film-title"><div className="wrap section film-layout">
          <div><p className="eyebrow">Portfolio video · 20 seconds</p><h2 id="film-title">See what I build.</h2><p>A short introduction to my portfolio and the kinds of projects we can work on together.</p>
            <details><summary>Read the video transcript</summary><p>Meet Mohammad Arif Khan, a web and AI developer. Connect to Masjid helps people find mosques and events. Connect to God helps beginners learn about Islam. Laptop Assistant opens apps and finds files by voice. Need a website or AI assistant? Contact Mohammad.</p></details>
          </div>
          <figure>
            <video controls playsInline preload="metadata" poster="/portfolio/showreel-poster.jpg" aria-label="Narrated portfolio promotional video" aria-describedby="film-title">
              <source src="/portfolio/portfolio-showreel-narrated.webm" type="video/webm" />
              <track kind="captions" src="/portfolio/portfolio-showreel-en.vtt" srcLang="en" label="English" />
              <a href="/portfolio/portfolio-showreel-narrated.webm">Download the promotional video</a>
            </video>
          </figure>
        </div></section>
        <section className="wrap section" id="services" aria-labelledby="services-title">
          <div className="section-head"><h2 id="services-title">How I can help</h2><p>For consultants, real estate professionals, clinics, law offices, and other organizations.</p></div>
          <div className="grid">
            <article className="service"><h3>Website design &amp; development</h3><p>Launch or refresh a mobile-friendly website that explains your services and makes it easy to send an inquiry or request an appointment.</p></article>
            <article className="service"><h3>Custom AI assistants</h3><p>Help visitors find information, answer common questions from approved resources, and direct requests to your team when they need a person.</p></article>
            <article className="service"><h3>Workflow automation</h3><p>Connect your forms, email, calendars, and business apps to streamline intake, scheduling, reminders, and follow-up.</p></article>
          </div>
        </section>
        <section className="wrap section" id="contact" aria-labelledby="contact-title"><div className="contact">
          <div><h2 id="contact-title">Have a project in mind?</h2><p>Tell me what you’d like to build, who it’s for, and what you want it to help them do.</p></div>
          <address><a className="button" href="mailto:mohammad.arifkhan10@outlook.com?subject=Project%20inquiry&amp;body=Hello%20Mohammad%2C%0A%0AI%27d%20like%20to%20discuss%20a%20project.%0A%0AOrganization%3A%0AWhat%20I%27d%20like%20to%20build%3A%0AIdeal%20timeline%3A%0A">Email about a project <span aria-hidden="true">↗</span></a><a href="mailto:mohammad.arifkhan10@outlook.com">mohammad.arifkhan10@outlook.com</a><a href="tel:+14169395525">+1 416-939-5525</a></address>
        </div></section>
      </div>
      <footer><div className="wrap"><span>Mohammad Arif Ul Huda Khan · Toronto, ON, Canada</span><span>Connect to Masjid sponsor · <a href="https://www.nextwis.ca/programs/">NextWis Digital Skills Education</a></span></div></footer>
    </div>
  )
}
