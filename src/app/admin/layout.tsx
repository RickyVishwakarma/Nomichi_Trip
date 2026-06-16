import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/queries";
import { AdminNav } from "@/components/admin/AdminNav";

// The admin shell. Middleware already blocks signed-out users, but we check
// again here as defence in depth and to load the current team member.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  return (
    <div className="min-h-screen bg-cream">
      <AdminNav name={profile.full_name || profile.email} />
      {/* Extra bottom padding on mobile so content clears the fixed tab bar. */}
      <main className="mx-auto w-full max-w-6xl px-5 py-8 pb-28 sm:pb-8">{children}</main>
    </div>
  );
}
