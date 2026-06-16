import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Lead, Trip } from "./types";
import { GROUP_TYPE_LABELS } from "./constants";
import { formatDateRange, formatPrice } from "./format";

// ---------------------------------------------------------------------------
// AI features, all server-side. Provider pipeline, in order of preference:
//
//   1. Anthropic Claude  (if ANTHROPIC_API_KEY is set)
//   2. Google Gemini     (if GEMINI_API_KEY is set)
//   3. A hardcoded, on-brand template fallback (always available)
//
// The result always comes back usable: if no key is configured, or a provider
// call fails, we fall back to a template built from the lead and trip data.
// Add a working key and live generation starts automatically. The key and the
// prompt never leave the server.
// ---------------------------------------------------------------------------

// Default to the most capable model. Swap to "claude-haiku-4-5" in this one
// place if you want a cheaper, faster model for these short drafts.
const ANTHROPIC_MODEL = "claude-opus-4-8";
const GEMINI_MODEL = "gemini-2.0-flash";

type Provider = "anthropic" | "gemini" | null;

function activeProvider(): Provider {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

// Where each result came from, so the UI can be honest about template drafts.
export type AISource = "anthropic" | "gemini" | "template";
export type AIResult = { ok: boolean; text: string; source: AISource };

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
- Never invent facts. Only use what you are given.
- Output only the requested text. No preamble, no reasoning, no explanation.`;

// --- Provider calls ---------------------------------------------------------

async function completeAnthropic(system: string, user: string, maxTokens: number): Promise<string> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  const res = await client.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  });
  return res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

async function completeGemini(system: string, user: string, maxTokens: number): Promise<string> {
  const key = process.env.GEMINI_API_KEY!;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 },
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    console.error(`Gemini error ${res.status}: ${body.slice(0, 300)}`);
    throw new Error(`HTTP_${res.status}`);
  }
  const data = await res.json();
  const text: string =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim() ?? "";
  if (!text) throw new Error("EMPTY");
  return text;
}

// Try the active provider, returning null on any failure so the caller can
// fall back to a template.
async function generate(system: string, user: string, maxTokens: number): Promise<{ text: string; source: AISource } | null> {
  const provider = activeProvider();
  if (!provider) return null;
  try {
    if (provider === "anthropic") {
      return { text: await completeAnthropic(system, user, maxTokens), source: "anthropic" };
    }
    return { text: await completeGemini(system, user, maxTokens), source: "gemini" };
  } catch {
    return null;
  }
}

// --- Small helpers ----------------------------------------------------------

function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] || "there";
}

function tripPhrase(trip: Trip | null): string {
  return trip ? `the ${trip.name} trip to ${trip.destination}` : "a Nomichi trip";
}

// --- 1) WhatsApp draft ------------------------------------------------------

function templateWhatsApp(lead: Lead, trip: Trip | null): string {
  const name = firstName(lead.name);
  const hopeLine = lead.hopes.trim()
    ? `You said you want it to feel like this: ${lead.hopes.trim()} We can plan around that.`
    : "Tell us a little about how you want the trip to feel, and we will plan around it.";
  return [
    `Hi ${name},`,
    "",
    `Thank you for your note about ${tripPhrase(trip)}. We keep our groups small and the pace slow, so it stays personal.`,
    "",
    hopeLine,
    "",
    "When suits you for a short call, a weekday or the weekend?",
    "",
    "Team Nomichi",
  ].join("\n");
}

export async function draftWhatsApp(lead: Lead, trip: Trip | null): Promise<AIResult> {
  const tripLine = trip
    ? `${trip.name} to ${trip.destination}, ${formatDateRange(trip.start_date, trip.end_date)}, ${formatPrice(trip.price_inr)} including GST.`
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

  const ai = await generate(NOMICHI_VOICE, user, 400);
  if (ai) return { ok: true, text: ai.text, source: ai.source };
  return { ok: true, text: templateWhatsApp(lead, trip), source: "template" };
}

// --- 2) Read the vibe -------------------------------------------------------

// Lightweight, honest heuristic for when no AI is configured. Looks for signals
// in what the traveller wrote. A suggestion only, never an automatic reject.
function templateVibe(lead: Lead): string {
  const text = lead.hopes.toLowerCase();
  const slow = ["slow", "quiet", "calm", "offbeat", "small", "personal", "read", "rest", "nature", "local"];
  const fast = ["party", "nightlife", "club", "back-to-back", "packed", "luxury", "five star", "5 star", "shopping"];
  const slowHit = slow.some((w) => text.includes(w));
  const fastHit = fast.some((w) => text.includes(w));

  if (slowHit && !fastHit) return "Likely fit | their note leans slow and personal, which is exactly our pace.";
  if (fastHit && !slowHit) return "Probably not a fit | their note leans fast and packed, which is not how we run trips.";
  return "Worth a chat | not enough in the note to tell. A quick call will make the fit clear.";
}

export async function readVibe(lead: Lead, trip: Trip | null): Promise<AIResult> {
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

  const ai = await generate(NOMICHI_VOICE, user, 150);
  if (ai) return { ok: true, text: ai.text, source: ai.source };
  return { ok: true, text: templateVibe(lead), source: "template" };
}

// --- 3) Summarise the call log ---------------------------------------------

function templateSummary(notes: { note: string; next_action: string }[]): string {
  if (notes.length === 0) return "No calls logged yet. Reach out and add the first note.";
  const last = notes[notes.length - 1];
  const next = last.next_action.trim() ? ` Next: ${last.next_action.trim()}` : " Next: agree the next step.";
  return `${notes.length} touchpoint${notes.length === 1 ? "" : "s"} so far. Last: ${last.note.trim()}.${next}`;
}

export async function summariseCallLog(
  notes: { note: string; next_action: string; created_at: string }[]
): Promise<AIResult> {
  if (notes.length === 0)
    return { ok: true, text: "No calls logged yet. Reach out and add the first note.", source: "template" };

  const log = notes
    .map((n, i) => `${i + 1}. ${n.note}${n.next_action ? ` (Next: ${n.next_action})` : ""}`)
    .join("\n");

  const user = `Here is the call log for one lead, oldest first:

${log}

Write ONE line that tells the associate where this stands and what to do next. No preamble. Under 30 words.`;

  const ai = await generate(NOMICHI_VOICE, user, 120);
  if (ai) return { ok: true, text: ai.text, source: ai.source };
  return { ok: true, text: templateSummary(notes), source: "template" };
}
