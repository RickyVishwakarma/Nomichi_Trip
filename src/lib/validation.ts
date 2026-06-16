import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared validation schemas. The same Zod schema validates on the client (for
// instant feedback) and again on the server (the real gate). Never trust the
// client alone.
// ---------------------------------------------------------------------------

// Phone: the brief explicitly wants us to handle bad phone numbers. We accept
// Indian and international formats, ignore spaces, dashes and brackets, and
// require a plausible number of digits. We normalise to a clean string.
const phoneCleaner = (raw: string) => raw.replace(/[\s\-().]/g, "");

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .transform(phoneCleaner)
  .refine((v) => /^\+?[0-9]{7,15}$/.test(v), {
    message: "Enter a valid phone number, with country code if outside India",
  });

export const enquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please tell us your name")
    .max(80, "That name looks a little long"),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("That email does not look right"),
  trip_id: z.string().uuid("Please pick a trip"),
  group_type: z.enum(["solo", "friends", "couple", "family"], {
    errorMap: () => ({ message: "Please choose who is travelling" }),
  }),
  preferred_month: z.string().trim().min(1, "Please pick a month"),
  hopes: z
    .string()
    .trim()
    .max(1000, "Let us keep this under 1000 characters")
    .default(""),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;

export const tripSchema = z
  .object({
    name: z.string().trim().min(2, "A trip needs a name"),
    destination: z.string().trim().min(2, "Where does it go"),
    start_date: z.string().min(1, "Start date is required"),
    end_date: z.string().min(1, "End date is required"),
    price_inr: z.coerce
      .number({ invalid_type_error: "Price must be a number" })
      .int("Price should be in whole rupees")
      .min(0, "Price cannot be negative"),
    total_seats: z.coerce
      .number({ invalid_type_error: "Seats must be a number" })
      .int()
      .min(0, "Seats cannot be negative"),
    status: z.enum(["open", "closed"]),
    description: z.string().trim().max(600, "Keep the description short").default(""),
  })
  .refine((t) => new Date(t.end_date) >= new Date(t.start_date), {
    message: "End date cannot be before the start date",
    path: ["end_date"],
  });

export type TripInput = z.infer<typeof tripSchema>;

export const touchpointSchema = z.object({
  lead_id: z.string().uuid(),
  note: z.string().trim().min(1, "Write what was said"),
  next_action: z.string().trim().max(300, "Keep the next action short").default(""),
});

export const statusSchema = z.object({
  lead_id: z.string().uuid(),
  status: z.enum([
    "new",
    "contacted",
    "qualified",
    "vibe_check_sent",
    "confirmed",
    "not_a_fit",
  ]),
});

export const ownerSchema = z.object({
  lead_id: z.string().uuid(),
  // empty string means "unassign"
  owner_id: z.union([z.string().uuid(), z.literal("")]),
});
