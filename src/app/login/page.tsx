import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Team login · Nomichi Trip Desk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;
  const safeRedirect =
    redirectTo && redirectTo.startsWith("/admin") ? redirectTo : "/admin";

  return (
    <main className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
        <Wordmark />
        <Link href="/" className="text-sm text-ink/60 hover:text-ink">
          Back to the trips
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <p className="text-sm font-medium uppercase tracking-wider text-rust">Trip Desk</p>
          <h1 className="mt-2 font-display text-3xl font-700 text-ink">Welcome back</h1>
          <p className="mt-2 mb-7 text-ink/65">
            Sign in to work your leads, log calls, and keep trips up to date.
          </p>
          <LoginForm redirectTo={safeRedirect} />
        </div>
      </div>
    </main>
  );
}
