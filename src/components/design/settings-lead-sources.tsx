"use client";

import { useState } from "react";
import clsx from "clsx";
import { ChevronDown, Plus, X } from "lucide-react";
import {
  SENDERS_MAX,
  SUBJECTS_MAX,
  SUGGESTED_SENDERS,
  cleanLeadSubjects,
  cleanSenderMatch,
  type LeadSender,
} from "@/lib/domain/design/lead-inbox";
import { ui } from "./design-shell";

export interface LeadSources {
  leadSenders: LeadSender[];
  ignoreSenders: string[];
  leadSubjects: string[];
  onlyListed: boolean;
}

/**
 * Which emails are leads (2 Dec 2026, Martin: "how will it know which emails to pull in as leads?"): senders whose
 * emails are leads, each with the lead source its deals carry (SolarQuotes offered in one press), senders that never
 * are, words in a subject that mark a lead, whether to read only those, and how to label leads in Gmail instead.
 */
export function LeadSourcesFields({ value, onChange }: { value: LeadSources; onChange: (next: LeadSources) => void }) {
  const set = (patch: Partial<LeadSources>) => {
    const next = { ...value, ...patch };
    // Reading only the lists needs a list to read from.
    if (!next.leadSenders.length && !next.leadSubjects.length) next.onlyListed = false;
    onChange(next);
  };
  const listed = value.leadSenders.length + value.leadSubjects.length;
  const suggestions = SUGGESTED_SENDERS.filter((s) => !value.leadSenders.some((x) => x.match === s.match));

  return (
    <div className="mt-5 border-t border-line pt-4" data-lead-sources>
      <p className="text-[15px] font-medium text-ink">Which emails are leads</p>
      <p className="mt-1 text-sm text-ink-2">
        Sol reads each new email and decides whether it&rsquo;s a lead. Tell him where your leads come from and he gets it right more often,
        and reads less.
      </p>

      <SenderList
        title="Always a lead, from these senders"
        hint="Your lead providers and website form. Their emails are read even from a no-reply address, and each new deal carries the lead source you give."
        withSource
        items={value.leadSenders}
        onChange={(leadSenders) => set({ leadSenders })}
        suggestions={suggestions}
      />

      <SenderList
        title="Never a lead, from these senders"
        hint="Suppliers, wholesalers, your accountant: passed over without Sol reading them, so no credit is used."
        items={value.ignoreSenders.map((match) => ({ match, source: "" }))}
        onChange={(list) => set({ ignoreSenders: list.map((x) => x.match) })}
      />

      <SubjectList items={value.leadSubjects} onChange={(leadSubjects) => set({ leadSubjects })} />

      <label className={clsx("mt-4 flex items-start gap-2.5 text-sm", !listed && "opacity-60")}>
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-[var(--sun-line)]"
          checked={value.onlyListed}
          disabled={!listed}
          onChange={(e) => set({ onlyListed: e.target.checked })}
          data-lead-only-listed
        />
        <span>
          <span className="text-ink">Read only emails from these senders or with these subject words</span>
          <span className="mt-0.5 block text-xs text-muted">
            {listed
              ? "Everything else is passed over unread. The cheapest way to run it, and best for a shared inbox."
              : "Add a lead sender or a subject word first."}
          </span>
        </span>
      </label>

      <LabelSteps />
    </div>
  );
}

function SenderList({
  title,
  hint,
  items,
  onChange,
  withSource = false,
  suggestions = [],
}: {
  title: string;
  hint: string;
  items: LeadSender[];
  onChange: (next: LeadSender[]) => void;
  withSource?: boolean;
  suggestions?: readonly LeadSender[];
}) {
  const [match, setMatch] = useState("");
  const [source, setSource] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const add = (s: LeadSender) => {
    const m = cleanSenderMatch(s.match);
    if (!m) return setProblem("Type a whole email address, or a domain such as solarquotes.com.au.");
    if (items.some((x) => x.match === m)) return setProblem("That sender is already on the list.");
    if (items.length >= SENDERS_MAX) return setProblem(`Up to ${SENDERS_MAX} senders.`);
    setProblem(null);
    onChange([...items, { match: m, source: s.source.trim().slice(0, 40) }]);
    setMatch("");
    setSource("");
  };
  return (
    <div className="mt-4">
      <p className={ui.label}>{title}</p>
      <p className="mt-0.5 text-xs text-muted">{hint}</p>
      {items.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
          {items.map((s) => (
            <li key={s.match} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 truncate text-ink">
                {s.match}
                {withSource && <span className="text-muted"> · {s.source || "Lead inbox"}</span>}
              </span>
              <button
                type="button"
                aria-label={`Take ${s.match} off`}
                className="rounded p-1 text-muted hover:text-danger"
                onClick={() => onChange(items.filter((x) => x.match !== s.match))}
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          className={clsx(ui.input, "min-w-0 flex-[2_1_14rem]")}
          value={match}
          placeholder="email@provider.com or provider.com"
          onChange={(e) => setMatch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add({ match, source });
            }
          }}
        />
        {withSource && (
          <input
            className={clsx(ui.input, "min-w-0 flex-[1_1_9rem]")}
            value={source}
            placeholder="Lead source, e.g. Website"
            maxLength={40}
            onChange={(e) => setSource(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add({ match, source });
              }
            }}
          />
        )}
        <button type="button" className={clsx(ui.quiet, "shrink-0")} disabled={!match.trim()} onClick={() => add({ match, source })}>
          <Plus className="size-4" aria-hidden /> Add
        </button>
      </div>
      {suggestions.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          Get leads from
          {suggestions.map((s) => (
            <button
              key={s.match}
              type="button"
              className="rounded-full border border-line px-2.5 py-1 text-ink hover:border-ink/40"
              onClick={() => add(s)}
            >
              + {s.source} ({s.match})
            </button>
          ))}
        </p>
      )}
      {problem && <p className="mt-1.5 text-xs text-danger">{problem}</p>}
    </div>
  );
}

function SubjectList({ items, onChange }: { items: string[]; onChange: (next: string[]) => void }) {
  const [word, setWord] = useState("");
  const add = () => {
    const next = cleanLeadSubjects([...items, word]);
    if (next.length > items.length) onChange(next);
    setWord("");
  };
  return (
    <div className="mt-4">
      <p className={ui.label}>A lead, when the subject has these words</p>
      <p className="mt-0.5 text-xs text-muted">
        For website forms and providers whose subject always says the same thing, e.g. &ldquo;Quote request&rdquo; or &ldquo;wants a
        quote&rdquo;. Any case.
      </p>
      {items.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {items.map((w) => (
            <span key={w} className="inline-flex items-center gap-1 rounded-full bg-surface-2 py-1 pl-2.5 pr-1 text-xs text-ink">
              {w}
              <button
                type="button"
                aria-label={`Take "${w}" off`}
                className="rounded-full p-0.5 text-muted hover:text-danger"
                onClick={() => onChange(items.filter((x) => x !== w))}
              >
                <X className="size-3" aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="mt-2 flex gap-2">
        <input
          className={clsx(ui.input, "min-w-0 flex-1")}
          value={word}
          placeholder="e.g. Quote request"
          maxLength={60}
          onChange={(e) => setWord(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button
          type="button"
          className={clsx(ui.quiet, "shrink-0")}
          disabled={word.trim().length < 3 || items.length >= SUBJECTS_MAX}
          onClick={add}
        >
          <Plus className="size-4" aria-hidden /> Add
        </button>
      </div>
    </div>
  );
}

/** How to have Gmail label leads as they arrive, for the label setting above. */
function LabelSteps() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4 rounded-xl bg-surface-2 px-4 py-3">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 text-left text-sm text-ink"
        onClick={() => setOpen((o) => !o)}
      >
        <span>Or let Gmail label your leads as they arrive</span>
        <ChevronDown className={clsx("size-4 text-muted transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-ink-2">
          <li>In Gmail, open a lead email, for example one from SolarQuotes.</li>
          <li>
            Press the three dots at the top of the email, then <span className="text-ink">Filter messages like these</span>.
          </li>
          <li>
            Gmail fills in the sender. Press <span className="text-ink">Create filter</span>.
          </li>
          <li>
            Tick <span className="text-ink">Apply the label</span>, choose <span className="text-ink">New label…</span> and call it Leads.
            Tick <span className="text-ink">Also apply filter to matching conversations</span> too.
          </li>
          <li>
            Press <span className="text-ink">Create filter</span>, do the same for each lead provider and your website form, then type{" "}
            <span className="text-ink">Leads</span> in the label box above.
          </li>
        </ol>
      )}
    </div>
  );
}
