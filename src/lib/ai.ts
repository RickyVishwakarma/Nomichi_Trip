import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Lead, Trip } from "./types";
import { GROUP_TYPE_LABELS } from "./constants";
import { formatDateRange, formatPrice } from "./format";

// ---------------------------------------------------------------------------
// AI features, all server-side. The Anthropic key never reaches the browser.
// If the key is missing, every function returns a clear, honest message
// instead of throwing, so the product keeps working without AI configured.
// ---------------------------------------------------------------------------

const MODEL = "claude-haiku-4-5-20251001";

function getClient(): Anthropic | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  return new Anthropic({ apiKey: key });
}

export const AI_DISABLED_MESSAGE =
  "AI is not configured. Add ANTHROPIC_API_KEY to your environment to turn this on.";

// The Nomichi voice, distilled into a system prompt so every AI output stays
// on brand: warm, honest, second person, short sentences, no exclamation
// marks, no em-dashes, no AI-isms like "unlock" or "embark".
const NOMICHI_VOICE = `You write for Nomichi, a community-led travel brand that runs slow, offbeat, small-group trips. Our tagline is "Travel that finds you".

Voice rules, follow them exactly:
- Warm, honest, specific, calm. Second person ("you").
- Short sentences.
- No exclamation marks.
- No em-dashes or en-dashes. Use a full stop or the word "to" instead.
- No AI-isms or hype words: never use "unlock", "elevate", "embark", "journey of a lifetime", "seamless", "curated experiences".
- Prefer a concrete detail over an abstract feeling.
- Never invent facts. Only use what you are given.`;

async function complete(
  client: Anthropic,
  system: string,
  user: string,
  maxTokens: number
): Promise<string> {
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  });
  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  return text;
}

// 1) Draft the first WhatsApp message for a lead.
export async function draftWhatsApp(
  lead: Lead,
  trip: Trip | null
): Promise<{ ok: boolean; text: string }> {
  const client = getClient();
  if (!client) return { ok: false, text: AI_DISABLED_MESSAGE };

  const tripLine = trip
    ? `${trip.name} to ${trip.destination}, ${formatDateRange(
        trip.start_date,
        trip.end_date
      )}, ${formatPrice(trip.price_inr)} including GST.`
    : "a Nomichi trip (no specific trip selected yet).";

  const user = `Write the first WhatsApp message to a new traveller who just enquired.

Their name: ${lead.name}
Trip they asked about: ${tripLine}
Who is travelling: ${GROUP_TYPE_LABELS[lead.group_type]}
Preferred month: ${lead.preferred_month}
What they hope the trip feels like: "${lead.hopes || "they did not say"}"

Rules:
- Greet them by first name.
- Reference one concrete thing they told us so it feels personal, not a template.
- Keep it to 3 or 4 short sentences.
- End with one easy question that moves things forward.
- Plain text, no markdown. Sign off as "Team Nomichi".`;

  try {
    const text = await complete(client, NOMICHI_VOICE, user, 400);
    return { ok: true, text };
  } catch {
    return { ok: false, text: "Could not reach the AI just now. Try again in a moment." };
  }
}

// 2) Read the vibe: is this traveller a fit for slow, small-group travel?
//    A suggestion only, never an automatic reject.
export async function readVibe(
  lead: Lead,
  trip: Trip | null
): Promise<{ ok: boolean; text: string }> {
  const client = getClient();
  if (!client) return { ok: false, text: AI_DISABLED_MESSAGE };

  const user = `Read the vibe of this enquiry. Decide if the traveller looks like a fit for slow, offbeat, small-group travel where the pace is gentle and the group is close.

Who is travelling: ${GROUP_TYPE_LABELS[lead.group_type]}
Trip of interest: ${trip ? `${trip.name} to ${trip.destination}` : "not specified"}
Preferred month: ${lead.preferred_month}
What they hope it feels like: "${lead.hopes || "they did not say"}"

Reply in exactly this format on a single line:
Likely fit | one short reason
or
Worth a chat | one short reason
or
Probably not a fit | one short reason

This is a suggestion to help the associate, never an automatic decision. Be fair and kind.`;

  try {
    const text = await complete(client, NOMICHI_VOICE, user, 150);
    return { ok: true, text };
  } catch {
    return { ok: false, text: "Could not reach the AI just now. Try again in a moment." };
  }
}

// 3) Summarise the call log into a one-line "where this stands, what to do next".
export async function summariseCallLog(
  notes: { note: string; next_action: string; created_at: string }[]
): Promise<{ ok: boolean; text: string }> {
  const client = getClient();
  if (!client) return { ok: false, text: AI_DISABLED_MESSAGE };
  if (notes.length === 0)
    return { ok: true, text: "No calls logged yet. Reach out and add the first note." };

  const log = notes
    .map((n, i) => `${i + 1}. ${n.note}${n.next_action ? ` (Next: ${n.next_action})` : ""}`)
    .join("\n");

  const user = `Here is the call log for one lead, oldest first:

${log}

Write ONE line that tells the associate where this stands and what to do next. No preamble. Under 30 words.`;

  try {
    const text = await complete(client, NOMICHI_VOICE, user, 120);
    return { ok: true, text };
  } catch {
    return { ok: false, text: "Could not reach the AI just now. Try again in a moment." };
  }
}
