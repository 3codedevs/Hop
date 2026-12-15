import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from '../../components/Link';

/** Set this before the pilot opens, so people can reach a person about their data. */
const CONTACT_EMAIL = '';
const UPDATED = '15 December 2026';

/** Hop's privacy policy, in plain language (phase 1, task 9). */
export function PrivacyScreen() {
  return (
    <article className="shell max-w-2xl py-7 lg:py-10">
      <Link to="/app/account" className="inline-flex min-h-11 items-center gap-1.5 text-[14px] text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Account
      </Link>
      <h1 className="mt-2 font-serif text-[40px] leading-[1.05] font-normal tracking-[-0.02em]">Privacy</h1>
      <p className="mt-2 text-[14px] text-muted">Last changed {UPDATED}</p>

      <div className="mt-6 rounded-[20px] bg-surface p-5 text-[15px] leading-relaxed ring-1 ring-line">
        <p className="font-semibold">The short version</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>You need an account to plan a trip. The live map and car rental work without one, and then everything stays on your phone.</li>
          <li>With an account, Hop keeps your email, saved places, saved trips and settings, so they follow you to any phone.</li>
          <li>Hop only uses your location when you tap “Use my location”, and doesn’t send or keep it.</li>
          <li>Hop doesn’t sell your data, show ads or track you around the web.</li>
          <li>
            You can delete everything, any time, in <Link to="/app/account" className="underline underline-offset-2">Account</Link> → Delete my data.
          </li>
        </ul>
      </div>

      <Part title="Without an account">
        <p>
          Your saved places, recent trips, settings and anything you try in the demo (like car bookings, ID details or cards) are kept in your browser on this phone. Hop’s servers never see them.
          Clearing your browser data or using Delete my data removes them.
        </p>
        <p>
          To plan a trip, your phone sends Hop the two stops and the time you picked. Hop works out the options and sends them back. It doesn’t keep the trip.
        </p>
      </Part>

      <Part title="With an account">
        <p>You need an account to plan a trip. Hop keeps:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>your email address, so you can log in and reset your password</li>
          <li>your password, scrambled so nobody at Hop can read it</li>
          <li>the places you save (like Home and Work) and the trips you save</li>
          <li>your settings: theme, language, Cowry and notification choices</li>
        </ul>
        <p>We use these only to log you in and keep your things the same on every phone you use. We don’t email you anything except links to confirm your email or reset your password.</p>
      </Part>

      <Part title="Your location">
        <p>
          Hop asks before using your location, and your browser asks too. If you say yes, Hop looks up where you are once, finds the nearest stop on your phone, and forgets the
          exact spot. It isn’t sent to Hop or saved. Hop never tracks you in the background.
        </p>
        <p>You can say no and pick a stop from the list instead. To change your mind, use the switch in Account → Privacy, or your browser’s settings.</p>
      </Part>

      <Part title="Home-safe check and sharing">
        <p>
          The contact you add for a home-safe check stays on your phone. In this version the text message to them is only shown, not sent. “Share my trip” uses your phone’s own share
          options, so you choose who gets it.
        </p>
      </Part>

      <Part title="Who helps us run Hop">
        <p>A few companies handle data for us, only to run Hop:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><span className="font-semibold">Supabase</span> stores accounts, in London, UK.</li>
          <li><span className="font-semibold">Resend</span> sends account emails, from the United States.</li>
          <li>
            <span className="font-semibold">Vercel</span> hosts the app. Like any website, it sees your internet address and the pages you open, and keeps these logs for a short time.
          </li>
          <li><span className="font-semibold">Google</span> gives us live road traffic between stops. It gets the stops, not you.</li>
        </ul>
        <p>So some of your data is handled outside Nigeria.</p>
      </Part>

      <Part title="How long we keep it">
        <p>
          Account data stays until you delete it. When you delete your account, it’s removed straight away. Copies in our database backups are written over within a few days.
          Fuel or fare reports you send stay, because other riders rely on them, but your name is taken off them.
        </p>
      </Part>

      <Part title="Your rights">
        <p>Under Nigeria’s Data Protection Act 2023 you can ask to see, correct, move or delete your data, and you can object to how we use it or take back your consent.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>See and change your saved things in the app.</li>
          <li>Delete your account and data in Account → Delete my data.</li>
          {CONTACT_EMAIL && (
            <li>
              For anything else, email <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-2">{CONTACT_EMAIL}</a>.
            </li>
          )}
        </ul>
        <p>
          If you’re not happy with how we handled your data, you can complain to the Nigeria Data Protection Commission at{' '}
          <a href="https://ndpc.gov.ng" target="_blank" rel="noreferrer" className="underline underline-offset-2">ndpc.gov.ng</a>.
        </p>
      </Part>

      <Part title="Changes">
        <p>If we change how Hop uses your data, we’ll update this page and the date at the top before the change happens.</p>
      </Part>
    </article>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-[19px] font-semibold tracking-[-0.01em]">{title}</h2>
      <div className="mt-2 space-y-3 text-[15px] leading-relaxed">{children}</div>
    </section>
  );
}
