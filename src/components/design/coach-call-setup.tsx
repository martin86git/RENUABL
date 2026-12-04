"use client";

/**
 * The agent's name, how the voice says it, and why it rings (18 Nov 2026, Martin: "we are missing fields for me to
 * enter the consultants name… a pronunciation field… a section that says reason for the call"). In the settings
 * beside its chat; the opening is shown as it will be said, changing as the fields are typed. Rules in
 * domain/design/call-setup.ts.
 */
import { useState } from "react";
import clsx from "clsx";
import { Loader2, TriangleAlert } from "lucide-react";
import {
  ANSWER_ASK_MAX,
  CALL_AUDIENCES,
  CALL_DIRECTIONS,
  DIRECTION_WORDS,
  USUAL_ANSWER_ASK,
  answerPreview,
  type CallDirection,
  type CallObjective,
  CALL_SETUP_COPY as COPY,
  OBJECTIVE_WORDS,
  OWN_OBJECTIVE_MAX,
  cleanObjective,
  objectiveWords,
  objectivesFor,
  REASON_MAX,
  SAID_AS_MAX,
  USUAL_REASON,
  cleanCallSetup,
  openingPreview,
  sameCallSetup,
  type CallSetup,
} from "@/lib/domain/design/call-setup";
import { CALLER_NAME_MAX } from "@/lib/domain/design/caller";
import { roleOfKey } from "@/lib/domain/install-call";
import { saveCallerName, type CallerState } from "@/lib/services/caller";
import { saveCallSetup } from "@/lib/services/coaching";

const field = "mt-1 w-full agent-field rounded-lg px-3 py-2 text-[13px] text-ink placeholder:text-muted focus:outline-none";
const label = "block text-[13px] font-semibold text-ink";

export function CallSetupSettings(props: {
  caller: CallerState;
  business: string;
  /** RENUABL's own business: the only one offered the RENUABL demo objective. */
  renuabl?: boolean;
  setup: CallSetup;
  editable: boolean;
  onSaved: (s: CallSetup) => void;
}) {
  const sales = roleOfKey(props.caller.role ?? "sales") === "sales";
  const [name, setName] = useState(props.caller.named ? props.caller.name : "");
  const [draft, setDraft] = useState<CallSetup>(props.setup);
  const [busy, setBusy] = useState(false);
  const [direction, setDirection] = useState<CallDirection>("calling");
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);

  const typedName = name.trim();
  const nameChanged = typedName !== (props.caller.named ? props.caller.name : "") && typedName.length > 0;
  // The script's fields are kept in their own form (coach-script-fields.tsx): this one never changes them.
  const current: CallSetup = { ...draft, brief: props.setup.brief };
  const setupChanged = !sameCallSetup(cleanCallSetup(current), props.setup);
  const change = (next: Partial<CallSetup>) => {
    setSaid(null);
    setDraft((d) => ({ ...d, ...next }));
  };

  const save = async () => {
    setBusy(true);
    setSaid(null);
    if (nameChanged) {
      const res = await saveCallerName(typedName, props.caller.role ?? "sales");
      if (!res.ok) {
        setBusy(false);
        return setSaid({ ok: false, text: res.message });
      }
    }
    if (setupChanged) {
      const res = await saveCallSetup(current);
      if (!res.ok) {
        setBusy(false);
        return setSaid({ ok: false, text: res.message });
      }
      setDraft(res.setup);
      props.onSaved(res.setup);
    }
    setBusy(false);
    setSaid({ ok: true, text: COPY.saved });
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && (nameChanged || setupChanged)) void save();
      }}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className={label}>{COPY.name}</span>
          <input
            value={name}
            onChange={(e) => {
              setSaid(null);
              setName(e.target.value);
            }}
            maxLength={CALLER_NAME_MAX}
            disabled={!props.editable || busy}
            placeholder={props.caller.name}
            autoComplete="off"
            className={field}
          />
        </label>
        <label className="block">
          <span className={label}>{COPY.saidAs}</span>
          <input
            value={draft.saidAs}
            onChange={(e) => change({ saidAs: e.target.value })}
            maxLength={SAID_AS_MAX}
            disabled={!props.editable || busy}
            placeholder="As spelled"
            title={COPY.saidAsHint}
            autoComplete="off"
            className={field}
          />
        </label>
      </div>

      {sales && (
        <div role="tablist" aria-label={COPY.direction} className="grid grid-cols-2 rounded-full bg-surface-2 p-0.5">
          {CALL_DIRECTIONS.map((d) => {
            const on = direction === d;
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={on}
                title={DIRECTION_WORDS[d].hint}
                onClick={() => setDirection(d)}
                className={clsx(
                  "truncate whitespace-nowrap rounded-full px-2 py-1.5 text-[12px] font-semibold",
                  on ? "bg-primary text-white shadow-sm" : "text-ink-2 hover:text-ink",
                )}
              >
                {DIRECTION_WORDS[d].label}
              </button>
            );
          })}
        </div>
      )}

      {sales && direction === "answering" && (
        <AnsweringFields
          draft={draft}
          disabled={!props.editable || busy}
          renuabl={Boolean(props.renuabl)}
          onChange={(answering) => change({ answering })}
          preview={answerPreview({
            name: typedName || props.caller.name,
            saidAs: draft.saidAs,
            business: props.business,
            ask: draft.answering?.ask ?? "",
          })}
        />
      )}

      {sales && direction === "calling" && (
        <>
          <fieldset disabled={!props.editable || busy}>
            <legend className={label}>{COPY.audience}</legend>
            <div className="mt-1 grid grid-cols-2 rounded-full bg-surface-2 p-0.5">
              {CALL_AUDIENCES.map((a) => {
                const on = draft.audience === a;
                return (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={on}
                    title={COPY.audiences[a][1]}
                    onClick={() => !on && change({ audience: a })}
                    className={clsx(
                      "truncate whitespace-nowrap rounded-full px-2 py-1.5 text-[12px] font-medium",
                      on ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {COPY.audiences[a][0]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="block">
            <span className={label}>{COPY.reason}</span>
            <textarea
              value={draft.reason}
              onChange={(e) => change({ reason: e.target.value })}
              maxLength={REASON_MAX}
              rows={2}
              disabled={!props.editable || busy}
              placeholder={USUAL_REASON[draft.audience]}
              title={COPY.reasonHint}
              className={clsx(field, "resize-none leading-snug")}
            />
          </label>

          <ObjectivePicker
            legend={COPY.objective}
            objective={cleanObjective(draft.objective)}
            own={draft.objectiveOwn ?? ""}
            renuabl={Boolean(props.renuabl)}
            disabled={!props.editable || busy}
            onChange={(objective, objectiveOwn) => change({ objective, objectiveOwn })}
          />

          {draft.audience === "cold" && (
            <p className="flex gap-2 rounded-xl bg-warning-soft px-3 py-2 text-[11.5px] leading-snug text-ink">
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
              <span>{COPY.cold}</span>
            </p>
          )}

          <div className="rounded-xl bg-canvas px-3 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{COPY.opening}</p>
            <p className="mt-1 text-[12.5px] leading-snug text-ink-2">
              “
              {openingPreview({
                name: typedName || props.caller.name,
                saidAs: draft.saidAs,
                business: props.business,
                audience: draft.audience,
                reason: draft.reason,
                intro: props.setup.brief?.intro,
              })}
              ”
            </p>
            <WorksTowards words={objectiveWords(cleanObjective(draft.objective), draft.objectiveOwn)} />
          </div>
        </>
      )}

      {props.editable ? (
        (nameChanged || setupChanged || busy || said) && (
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busy || !(nameChanged || setupChanged)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-white disabled:bg-surface-2 disabled:text-muted"
            >
              {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
              Save
            </button>
            {said && <p className={clsx("text-xs", said.ok ? "text-ink-2" : "text-danger")}>{said.text}</p>}
          </div>
        )
      ) : (
        <p className="text-xs text-muted">Only an admin can change these.</p>
      )}
    </form>
  );
}

/** How it answers a call to the business's number: its first question and what it works towards. */
function AnsweringFields(props: {
  draft: CallSetup;
  disabled: boolean;
  renuabl: boolean;
  onChange: (a: { ask: string; objective?: CallObjective; objectiveOwn?: string }) => void;
  preview: string;
}) {
  const ask = props.draft.answering?.ask ?? "";
  const objective = cleanObjective(props.draft.answering?.objective);
  const own = props.draft.answering?.objectiveOwn ?? "";
  const set = (next: { ask?: string; objective?: CallObjective; objectiveOwn?: string }) =>
    props.onChange({ ask: next.ask ?? ask, objective: next.objective ?? objective, objectiveOwn: next.objectiveOwn ?? own });
  return (
    <>
      <label className="block">
        <span className={label}>{COPY.answerAsk}</span>
        <input
          value={ask}
          onChange={(e) => set({ ask: e.target.value })}
          maxLength={ANSWER_ASK_MAX}
          disabled={props.disabled}
          placeholder={USUAL_ANSWER_ASK}
          title={COPY.answerAskHint}
          autoComplete="off"
          className={field}
        />
      </label>

      <ObjectivePicker
        legend={COPY.answerObjective}
        objective={objective}
        own={own}
        renuabl={props.renuabl}
        disabled={props.disabled}
        onChange={(o, text) => set({ objective: o, objectiveOwn: text })}
      />

      <div className="rounded-xl bg-canvas px-3 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{COPY.answerOpening}</p>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-2">“{props.preview}”</p>
        <WorksTowards words={objectiveWords(objective, own)} />
        <p className="mt-1.5 text-[11px] leading-snug text-muted">
          {COPY.answerWho} {COPY.answerNumber}
        </p>
      </div>
    </>
  );
}

/** "Then works towards: …" under the opening, when there is an objective. */
function WorksTowards({ words }: { words: string | null }) {
  if (!words) return null;
  return (
    <p className="mt-1.5 text-[11.5px] text-muted">
      Then works towards: <span className="font-medium text-ink">{words.charAt(0).toLowerCase() + words.slice(1)}</span>
    </p>
  );
}

/**
 * What the call works towards: the set objectives (the RENUABL demo only for RENUABL's own business), or one the business
 * types itself (4 Dec 2026, Martin: "I should also be able to set an objective").
 */
function ObjectivePicker(props: {
  legend: string;
  objective: CallObjective;
  own: string;
  renuabl: boolean;
  disabled: boolean;
  onChange: (objective: CallObjective, own: string) => void;
}) {
  // A demo kept on a business that isn't RENUABL's reads as none: it is never used on its calls.
  const objective = props.objective === "demo" && !props.renuabl ? "none" : props.objective;
  return (
    <fieldset disabled={props.disabled}>
      <legend className={label}>{props.legend}</legend>
      <p className="text-[11px] text-muted">{COPY.objectiveHint}</p>
      <div role="radiogroup" aria-label={props.legend} className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {objectivesFor(props.renuabl).map((o) => {
          const on = objective === o;
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={on}
              title={OBJECTIVE_WORDS[o].hint}
              onClick={() => !on && props.onChange(o, props.own)}
              className={clsx(
                "rounded-lg px-2.5 py-1.5 text-left text-[12px] leading-tight ring-1 transition",
                on
                  ? "bg-primary font-medium text-white ring-primary"
                  : "bg-surface text-ink-2 ring-line hover:text-ink hover:ring-sun-line",
                o === "none" && "sm:col-span-2",
              )}
            >
              {OBJECTIVE_WORDS[o].label}
            </button>
          );
        })}
      </div>
      {objective === "own" ? (
        <label className="mt-2 block">
          <span className="sr-only">Your own objective</span>
          <textarea
            value={props.own}
            onChange={(e) => props.onChange("own", e.target.value)}
            maxLength={OWN_OBJECTIVE_MAX}
            rows={2}
            autoFocus={!props.own}
            placeholder="e.g. Find out when their current panels were installed and whether they'd like a battery quote"
            className={clsx(field, "resize-none leading-snug")}
          />
          <span className="mt-1 block text-[11px] leading-snug text-ink-2">{OBJECTIVE_WORDS.own.hint}</span>
        </label>
      ) : (
        <p className="mt-1 text-[11px] leading-snug text-ink-2">{OBJECTIVE_WORDS[objective].hint}</p>
      )}
    </fieldset>
  );
}
