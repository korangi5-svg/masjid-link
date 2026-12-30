import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/site/page-header'

export const metadata: Metadata = { title: 'Privacy Policy' }

export default function PolicyPage() {
  return (
    <>
      <PageHeader eyebrow="Site information" title="Privacy Policy" description="Connect to Masjid" />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <section>
          <h2 className="text-xl font-semibold text-navy">Information you share</h2>
          <p className="mt-2 leading-relaxed">When you create an account, Connect to Masjid uses your email and any profile details you provide. Saved masjids and event RSVPs are associated with your account. If you use the contact form, we receive the details and message you submit so we can respond.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Sign in with Google</h2>
          <p className="mt-2 leading-relaxed">If you choose Google sign-in, Google and our authentication provider, Supabase, handle the sign-in. Connect to Masjid uses basic account information such as your name and email to identify your account and provide account features. The sign-in flow does not request access to your Gmail inbox, Drive files, or contacts.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Location, browser storage, and site requests</h2>
          <p className="mt-2 leading-relaxed">If you choose Near me, your browser asks for permission to share your location so the site can find nearby masjids. When you type a city, address, or postal code, that query may be sent to a mapping provider to find a location. The site uses browser storage for sign-in sessions, preferences, and an identifier for its approximate visitor count.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Service providers and external links</h2>
          <p className="mt-2 leading-relaxed">Hosting, authentication, mapping, and email providers process information to deliver site features. External websites and media providers have their own privacy practices.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Questions about your data</h2>
          <p className="mt-2 leading-relaxed">Use the contact page to ask about accessing, correcting, or deleting information associated with your account. We may need to verify that the account is yours before acting on a request.</p>
        </section>
        <Link className="font-semibold text-teal-dark underline" href="/contact">Contact Connect to Masjid</Link>
      </div>
    </>
  )
}
