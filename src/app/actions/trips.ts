"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { tripSchema } from "@/lib/validation";

export type TripState = {
  error: string | null;
  fieldErrors?: Record<string, string>;
};

function parseTrip(formData: FormData) {
  return tripSchema.safeParse({
    name: formData.get("name"),
    destination: formData.get("destination"),
    start_date: formData.get("start_date"),
    end_date: formData.get("end_date"),
    price_inr: formData.get("price_inr"),
    total_seats: formData.get("total_seats"),
    status: formData.get("status"),
    description: formData.get("description") ?? "",
  });
}

function collectFieldErrors(
  issues: { path: (string | number)[]; message: string }[]
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

export async function createTrip(
  _prev: TripState,
  formData: FormData
): Promise<TripState> {
  const parsed = parseTrip(formData);
  if (!parsed.success) {
    return { error: "Please check the highlighted fields.", fieldErrors: collectFieldErrors(parsed.error.issues) };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("trips").insert(parsed.data);
  if (error) return { error: "Could not create the trip. Try again." };

  revalidatePath("/admin/trips");
  revalidatePath("/");
  redirect("/admin/trips");
}

export async function updateTrip(
  id: string,
  _prev: TripState,
  formData: FormData
): Promise<TripState> {
  const parsed = parseTrip(formData);
  if (!parsed.success) {
    return { error: "Please check the highlighted fields.", fieldErrors: collectFieldErrors(parsed.error.issues) };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("trips").update(parsed.data).eq("id", id);
  if (error) return { error: "Could not save the trip. Try again." };

  revalidatePath("/admin/trips");
  revalidatePath(`/admin/trips/${id}`);
  revalidatePath("/");
  redirect("/admin/trips");
}
