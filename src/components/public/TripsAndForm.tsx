"use client";

import { useRef, useState } from "react";
import type { Trip } from "@/lib/types";
import { TripCard } from "./TripCard";
import { EnquiryForm } from "./EnquiryForm";

// Client island that ties the trip grid to the enquiry form: clicking
// "Enquire" on a card pre-selects that trip and scrolls to the form. Kept as
// the only interactive piece so the rest of the page stays a server component.
export function TripsAndForm({ trips }: { trips: Trip[] }) {
  const [tripId, setTripId] = useState<string>(trips[0]?.id ?? "");
  const formRef = useRef<HTMLDivElement>(null);

  function enquireAbout(id: string) {
    setTripId(id);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <section id="trips" className="mx-auto w-full max-w-5xl px-5 py-12 sm:py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wider text-rust">Open trips</p>
            <h2 className="mt-1 font-display text-3xl font-600 text-ink sm:text-4xl">
              Where we are headed next
            </h2>
          </div>
        </div>

        {trips.length === 0 ? (
          <div className="card p-10 text-center">
            <h3 className="font-display text-xl font-600 text-ink">No open trips right now</h3>
            <p className="mx-auto mt-2 max-w-sm text-ink/60">
              We are planning the next set of journeys. Leave us a note below and we will
              tell you the moment a trip opens.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} onEnquire={() => enquireAbout(trip.id)} />
            ))}
          </div>
        )}
      </section>

      {trips.length > 0 && (
        <section id="enquiry" ref={formRef} className="mx-auto w-full max-w-2xl px-5 pb-20 pt-4">
          <EnquiryForm trips={trips} tripId={tripId} onTripChange={setTripId} />
        </section>
      )}
    </>
  );
}
