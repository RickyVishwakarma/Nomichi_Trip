import Link from "next/link";
import { getOpenTrips } from "@/lib/queries";
import { Wordmark } from "@/components/Wordmark";
import { TripsAndForm } from "@/components/public/TripsAndForm";

// Public, mobile-first enquiry page. Reads live open trips from Supabase, so
// a trip created in the admin shows up here automatically.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const trips = await getOpenTrips();

  return (
    <main className="min-h-screen">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Wordmark />
        <Link href="/login" className="text-sm text-ink/60 hover:text-ink">
          Team login
        </Link>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-5xl px-5 pt-8 sm:pt-14">
        <p className="text-sm font-medium uppercase tracking-wider text-rust">
          Wander · Connect · Belong
        </p>
        <h1 className="mt-3 max-w-2xl font-display text-4xl font-700 leading-[1.05] text-ink sm:text-6xl">
          Travel that finds you
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/70">
          We run slow, offbeat, small-group journeys for people who want a trip to feel
          personal. Browse what is open, tell us how you want it to feel, and we will take
          it from there.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href="#trips" className="btn-primary">
            See open trips
          </a>
          <a href="#enquiry" className="btn-ghost">
            Send an enquiry
          </a>
        </div>
      </section>

      <TripsAndForm trips={trips} />

      {/* App-like sticky enquiry bar on mobile. Pure anchor, no JS needed. */}
      {trips.length > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-cream/95 px-4 py-3 backdrop-blur sm:hidden"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
        >
          <a href="#enquiry" className="btn-primary w-full">
            Send an enquiry
          </a>
        </div>
      )}

      <footer className="border-t border-ink/10 bg-sand/10">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-start justify-between gap-3 px-5 py-8 pb-24 text-sm text-ink/55 sm:flex-row sm:items-center sm:pb-8">
          <Wordmark subtle />
          <p>Nomichi Explorers Private Limited. Travel that finds you.</p>
        </div>
      </footer>
    </main>
  );
}
