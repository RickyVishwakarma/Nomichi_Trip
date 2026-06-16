"use client";

import { useState, useTransition } from "react";
import { generateVibe, generateWhatsApp, summariseLead } from "@/app/actions/ai";

type Tool = "whatsapp" | "vibe" | "summary";

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: "whatsapp", label: "Draft WhatsApp", hint: "A warm first message in our voice." },
  { id: "vibe", label: "Read the vibe", hint: "A fit suggestion, never a decision." },
  { id: "summary", label: "Summarise calls", hint: "Where this stands, what to do next." },
];

// The AI assistant on a lead. Each tool calls a server action that talks to
// the model server-side. Results can be copied; nothing sends automatically.
export function AIPanel({ leadId }: { leadId: string }) {
  const [active, setActive] = useState<Tool | null>(null);
  const [result, setResult] = useState<{
    ok: boolean;
    text: string;
    source?: "anthropic" | "gemini" | "template";
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function run(tool: Tool) {
    setActive(tool);
    setResult(null);
    setCopied(false);
    startTransition(async () => {
      const fn =
        tool === "whatsapp" ? generateWhatsApp : tool === "vibe" ? generateVibe : summariseLead;
      const res = await fn(leadId);
      setResult(res);
    });
  }

  async function copy() {
    if (!result?.text) return;
    await navigator.clipboard.writeText(result.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section className="card p-5">
      <div className="flex items-center gap-2">
        <h2 className="font-display text-lg font-600 text-ink">AI assist</h2>
        <span className="chip bg-yellow/30 text-ink">beta</span>
      </div>
      <p className="mt-1 text-sm text-ink/55">
        A starting point you can edit. It never messages anyone for you.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-2">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => run(t.id)}
            disabled={isPending}
            className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm transition-colors disabled:opacity-60 ${
              active === t.id
                ? "border-rust bg-rust/10"
                : "border-ink/10 hover:border-ink/25"
            }`}
          >
            <span>
              <span className="font-medium text-ink">{t.label}</span>
              <span className="block text-xs text-ink/50">{t.hint}</span>
            </span>
            {isPending && active === t.id && (
              <span className="text-xs text-ink/40">Thinking</span>
            )}
          </button>
        ))}
      </div>

      {result && (
        <div className="mt-4">
          <div
            className={`whitespace-pre-wrap rounded-xl px-4 py-3 text-sm ${
              result.ok ? "bg-cream text-ink ring-1 ring-ink/10" : "bg-rust/10 text-rust"
            }`}
          >
            {result.text}
          </div>
          <div className="mt-3 flex items-center gap-3">
            {result.ok && (
              <button onClick={copy} className="btn-ghost text-sm">
                {copied ? "Copied" : "Copy"}
              </button>
            )}
            {result.source === "template" && (
              <span className="text-xs text-ink/45">
                Template draft. Add an AI key for a tailored version.
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
