import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <Wordmark />
      <h1 className="mt-8 font-display text-4xl font-700 text-ink">This page wandered off</h1>
      <p className="mt-2 max-w-sm text-ink/60">
        The page you were looking for is not here. It may have moved, or the link may be old.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Back to the trips
      </Link>
    </main>
  );
}
