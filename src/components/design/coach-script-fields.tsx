"use client";

/**
 * A voice agent's script in fields (30 Nov 2026, Martin: "i need it to have fields. for example objective, intro, do,
 * dont, close with"). Kept on the script in use and filed with it when another is chosen; every new-lead call it
 * makes (and a test call) is given them after every rule it keeps. Rules in domain/design/call-setup.ts.
 */
import { useState } from "react";
import clsx from "clsx";
import { Loader2 } from "lucide-react";
import {
  BRIEF_LIMITS,
  EMPTY_BRIEF,
  briefLines,
  cleanBrief,
  sameBrief,
  type CallSetup,
  type ScriptBrief,
} from "@/lib/domain/design/call-setup";
import { saveCallSetup } from "@/lib/services/coaching";

const box =
  "mt-1 block w-full resize-none rounded-lg bg-surface px-2.5 py-1.5 text-[13px] leading-snug text-ink ring-1 ring-line placeholder:text-muted focus:outline-none focus:ring-sun-line disabled:bg-canvas disabled:text-muted";

type Draft = { goal: string; intro: string; dos: string; donts: string; close: string };
const toDraft = (b: ScriptBrief): Draft => ({ ...b, dos: b.dos.join("\n"), donts: b.donts.join("\n") });
const fromDraft = (d: Draft): ScriptBrief => cleanBrief({ ...d, dos: briefLines(d.dos), donts: briefLines(d.donts) });

const FIELDS: { key: keyof Draft; label: string; hint: string; placeholder: string; lines?: boolean }[] = [
  {
    key: "goal",
    label: "Objective",
    hint: "What this call is for.",
    placeholder: "Show them their business could have voice agents calling its customers, and book a demo.",
  },
  {
    key: "intro",
    label: "Intro",
    hint: "What it says once they've answered. Its name, whose assistant it is and that it's automated are always said.",
    placeholder: "Hi, it's Gary, Renewable's automated voice assistant. Would you like help booking in a demo with our team?",
  },
  {
    key: "dos",
    label: "Do",
    hint: "One a line.",
    placeholder: "Explain this call is the demo\nGive examples: booking sales appointments, installs, customer service\nKeep answers short",
    lines: true,
  },
  {
    key: "donts",
    label: "Don't",
    hint: "One a line.",
    placeholder: "Quote prices\nTalk over them",
    lines: true,
  },
  {
    key: "close",
    label: "Close with",
    hint: "How it ends the call.",
    placeholder: "Read back the demo day and time, thank them and say goodbye.",
  },
];

export function ScriptFields(props: { setup: CallSetup; editable: boolean; onSaved: (s: CallSetup) => void }) {
  const kept = props.setup.brief ?? EMPTY_BRIEF;
  const [draft, setDraft] = useState<Draft>(toDraft(kept));
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = !sameBrief(fromDraft(draft), kept);

  const save = async () => {
    setBusy(true);
    setSaid(null);
    const res = await saveCallSetup({ ...props.setup, brief: fromDraft(draft) });
    setBusy(false);
    if (!res.ok) return setSaid({ ok: false, text: res.message });
    setDraft(toDraft(res.setup.brief ?? EMPTY_BRIEF));
    props.onSaved(res.setup);
    setSaid({ ok: true, text: "Saved. Used from the next call." });
  };

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (changed && !busy) void save();
      }}
    >
      {FIELDS.map((f) => (
        <label key={f.key} className="block">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-[12px] font-semibold text-ink">{f.label}</span>
            <span className="text-[11px] text-muted">{f.hint}</span>
          </span>
          <textarea
            value={draft[f.key]}
            onChange={(e) => {
              setSaid(null);
              setDraft((d) => ({ ...d, [f.key]: e.target.value }));
            }}
            rows={f.lines ? Math.min(8, Math.max(3, draft[f.key].split("\n").length)) : 2}
            maxLength={f.lines ? BRIEF_LIMITS.line * BRIEF_LIMITS.lines : BRIEF_LIMITS.text}
            disabled={!props.editable || busy}
            placeholder={f.placeholder}
            className={box}
          />
        </label>
      ))}
      {props.editable ? (
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={busy || !changed}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-white disabled:bg-surface-2 disabled:text-muted"
          >
            {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            Save script
          </button>
          {said && <p className={clsx("text-xs", said.ok ? "text-ink-2" : "text-danger")}>{said.text}</p>}
        </div>
      ) : (
        <p className="text-xs text-muted">Only an admin can change the script.</p>
      )}
    </form>
  );
}
