"use client";

/**
 * A voice agent's roles, beside its chat (1 Dec 2026, Martin: "its almost like i need to select the persona… each
 * role would contain a name / title, and a description. then clicking into one would avail the settings for that
 * particular role"). Every role is live at once; each kind of call goes to one of them (domain/design/call-scripts.ts).
 * A card a role: its name, what it is, the calls it is used for. Opening one makes it the role the chat coaches and
 * shows its settings; New role makes another, blank or as a copy of the one open.
 */
import { useState } from "react";
import clsx from "clsx";
import { Check, Globe, Loader2, Pencil, Plus, Settings, Users, X } from "lucide-react";
import {
  CALL_KINDS,
  DESCRIPTION_MAX,
  KIND_WORDS,
  ROLES_COPY as COPY,
  SCRIPT_NAME_MAX,
  namedForColdCalls,
  scriptWords,
  type CallKind,
  type ScriptLine,
} from "@/lib/domain/design/call-scripts";
import { CALL_AUDIENCES, CALL_SETUP_COPY, type CallAudience, type CallSetup } from "@/lib/domain/design/call-setup";
import type { CoachNote } from "@/lib/domain/design/coaching";
import { changeScript } from "@/lib/services/coaching";
import { callerFor, saveLeadAgent, useCallerInfo } from "@/lib/services/caller";
import type { CallerKey } from "@/lib/domain/install-call";
import { PaneHead } from "./coach-pane-head";

type Changed = { notes: CoachNote[]; setup: CallSetup; scripts: ScriptLine[] };
const keyOf = (s: ScriptLine) => s.id ?? "open";
const field =
  "w-full rounded-lg bg-surface px-2.5 py-1.5 text-[13px] text-ink ring-1 ring-line placeholder:text-muted focus:outline-none focus:ring-sun-line";
const chip = "rounded-full px-2 py-0.5 text-[11px] font-medium";
const quiet = "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-ink-2 ring-1 ring-line hover:text-ink";
const solid =
  "inline-flex h-7 items-center gap-1 rounded-full bg-primary px-3 text-[11.5px] font-semibold text-white disabled:bg-surface-2 disabled:text-muted";

/** The kinds of call as ticks: one a role already holds stays ticked (a kind always has a role). */
function UsesPicker(props: {
  held: readonly CallKind[];
  picked: readonly CallKind[];
  whose: (k: CallKind) => string | null;
  onPick: (k: CallKind[]) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{COPY.usedFor}</legend>
      <div className="mt-1.5 space-y-1">
        {CALL_KINDS.map((k) => {
          const held = props.held.includes(k);
          const on = held || props.picked.includes(k);
          const from = !held ? props.whose(k) : null;
          return (
            <label
              key={k}
              className={clsx("flex items-start gap-2 rounded-lg px-2 py-1.5", held ? "bg-canvas" : "hover:bg-canvas")}
              title={held ? COPY.held : undefined}
            >
              <input
                type="checkbox"
                className="mt-0.5 size-3.5 accent-[var(--sun-line)]"
                checked={on}
                disabled={held}
                onChange={(e) => props.onPick(e.target.checked ? [...props.picked, k] : props.picked.filter((p) => p !== k))}
              />
              <span className="min-w-0">
                <span className="block text-[12.5px] font-medium text-ink">{KIND_WORDS[k].label}</span>
                <span className="block text-[11px] leading-snug text-muted">
                  {KIND_WORDS[k].hint}
                  {from && on ? ` Moves from ${from}.` : from ? ` Now: ${from}.` : ""}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="mt-1 text-[11px] text-muted">{COPY.usesHint}</p>
    </fieldset>
  );
}

/**
 * Which sales agent rings new leads from the website by itself (5 Dec 2026, Martin: "i need to be able to set the
 * dedicated voice agent for the renuabl.com.au website test"). One for the business; the first until another is set.
 */
function WebsiteLeads(props: { agent: CallerKey; name: string; editable: boolean }) {
  const info = useCallerInfo();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  if (!info.ready) return null;
  const mine = info.leadAgent === props.agent;
  return (
    <section className={clsx("rounded-2xl p-3 ring-1", mine ? "bg-sun/40 ring-sun-line/50" : "bg-surface ring-line")}>
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        <Globe className="size-3.5" aria-hidden /> {COPY.websiteLeads}
      </p>
      <p className="mt-1 text-[12.5px] leading-snug text-ink">
        {mine ? COPY.ringsLeads(props.name) : COPY.othersLeads(callerFor(info, info.leadAgent).name)}
      </p>
      {!mine && props.editable && (
        <button
          type="button"
          className={clsx(solid, "mt-2")}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setSaid(null);
            const res = await saveLeadAgent(props.agent);
            setBusy(false);
            if (!res.ok) setSaid(res.message);
          }}
        >
          {busy ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Check className="size-3" aria-hidden />}
          {COPY.takeLeads(props.name)}
        </button>
      )}
      {said && <p className="mt-1.5 text-xs text-danger">{said}</p>}
    </section>
  );
}

export function CoachRoles(props: {
  name: string;
  /** This agent's key, for the website leads card (sales agents only). */
  agent?: CallerKey;
  /** A sales agent's roles are tied to kinds of call; the post-sale agent's calls are all its own. */
  sales: boolean;
  roles: ScriptLine[];
  editable: boolean;
  onChanged: (r: Changed) => void;
  /** Shows the settings of the role open. */
  onSettings: () => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ key: string; name: string; description: string; uses: CallKind[] } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [adding, setAdding] = useState<{
    name: string;
    description: string;
    uses: CallKind[];
    copy: boolean;
    audience: CallAudience | null;
  } | null>(null);
  const whose = (except: string | null) => (k: CallKind) =>
    props.roles.find((r) => keyOf(r) !== except && r.uses.includes(k))?.name ?? null;

  const run = async (key: string, changes: Parameters<typeof changeScript>[0][], after?: () => void) => {
    setBusy(key);
    setSaid(null);
    let last: Changed | null = null;
    for (const change of changes) {
      const res = await changeScript(change);
      if (!res.ok) {
        setBusy(null);
        if (last) props.onChanged(last);
        return setSaid(res.message);
      }
      last = res;
    }
    setBusy(null);
    after?.();
    if (last) props.onChanged(last);
  };

  return (
    <aside aria-label={COPY.title(props.name)} className="flex w-full shrink-0 flex-col bg-canvas sm:w-[var(--coach-roles)]">
      <PaneHead icon={<Users className="size-4 text-sun-line" aria-hidden />} title={COPY.title(props.name)} onClose={props.onClose} />
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
        <p className="text-xs leading-snug text-muted">{COPY.what(props.name)}</p>
        {said && <p className="rounded-lg bg-surface px-2.5 py-2 text-xs text-danger ring-1 ring-line">{said}</p>}
        {props.sales && props.agent && <WebsiteLeads agent={props.agent} name={props.name} editable={props.editable} />}
        {props.roles.map((r) => {
          const key = keyOf(r);
          const open = r.id === null;
          const edit = editing?.key === key ? editing : null;
          return (
            <section key={key} className={clsx("rounded-2xl bg-surface p-3 ring-1", open ? "ring-sun-line" : "ring-line")}>
              {edit ? (
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!edit.name.trim()) return;
                    void run(
                      key,
                      [
                        ...(edit.name.trim() !== r.name ? [{ do: "rename" as const, id: r.id, name: edit.name }] : []),
                        { do: "describe" as const, id: r.id, description: edit.description, ...(props.sales ? { uses: edit.uses } : {}) },
                      ],
                      () => setEditing(null),
                    );
                  }}
                >
                  <input
                    autoFocus
                    value={edit.name}
                    maxLength={SCRIPT_NAME_MAX}
                    onChange={(e) => setEditing({ ...edit, name: e.target.value })}
                    aria-label="Role name"
                    className={field}
                  />
                  <textarea
                    value={edit.description}
                    maxLength={DESCRIPTION_MAX}
                    rows={2}
                    onChange={(e) => setEditing({ ...edit, description: e.target.value })}
                    placeholder={COPY.descriptionPlaceholder}
                    aria-label="Role description"
                    className={clsx(field, "resize-none")}
                  />
                  {props.sales && (
                    <UsesPicker held={r.uses} picked={edit.uses} whose={whose(key)} onPick={(uses) => setEditing({ ...edit, uses })} />
                  )}
                  <div className="flex justify-end gap-1.5">
                    <button type="button" className={quiet} onClick={() => setEditing(null)}>
                      Cancel
                    </button>
                    <button type="submit" className={solid} disabled={busy !== null || !edit.name.trim()}>
                      {busy === key ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Check className="size-3" aria-hidden />}
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{r.name}</p>
                      <p className={clsx("mt-0.5 text-xs leading-snug", r.description ? "text-ink-2" : "text-muted")}>
                        {r.description || (props.editable ? "No description yet." : "")}
                      </p>
                    </div>
                    {open && <span className={clsx(chip, "shrink-0 bg-sun font-semibold text-sun-ink")}>{COPY.open}</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {props.sales &&
                      (r.uses.length > 0 ? (
                        r.uses.map((k) => (
                          <span key={k} className={clsx(chip, "bg-canvas text-ink-2 ring-1 ring-line")} title={KIND_WORDS[k].hint}>
                            {KIND_WORDS[k].label}
                          </span>
                        ))
                      ) : (
                        <span className={clsx(chip, "border border-dashed border-line text-muted")}>Only when you pick it</span>
                      ))}
                  </div>
                  <p className="mt-2 text-[11px] text-muted">
                    {scriptWords(r, props.sales)}
                    {open ? ` · ${COPY.openNote}` : ""}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {open ? (
                      <button type="button" className={solid} onClick={props.onSettings}>
                        <Settings className="size-3" aria-hidden />
                        Settings
                      </button>
                    ) : (
                      props.editable && (
                        <button
                          type="button"
                          className={solid}
                          disabled={busy !== null}
                          onClick={() => void run(key, [{ do: "use", id: r.id as string }], props.onSettings)}
                        >
                          {busy === key && <Loader2 className="size-3 animate-spin" aria-hidden />}
                          Open
                        </button>
                      )
                    )}
                    {props.editable && (
                      <button
                        type="button"
                        className={quiet}
                        onClick={() => {
                          setRemoving(null);
                          setEditing({ key, name: r.name, description: r.description, uses: [] });
                        }}
                      >
                        <Pencil className="size-3" aria-hidden />
                        Edit
                      </button>
                    )}
                    {props.editable &&
                      !open &&
                      (removing === key ? (
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => void run(key, [{ do: "forget", id: r.id as string }], () => setRemoving(null))}
                          className="ml-auto h-7 rounded-full bg-danger px-2.5 text-[11.5px] font-semibold text-white"
                        >
                          Remove {r.name}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="ml-auto grid size-7 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink"
                          aria-label={`Remove ${r.name}`}
                          title="Remove"
                          onClick={() => setRemoving(key)}
                        >
                          <X className="size-3.5" aria-hidden />
                        </button>
                      ))}
                  </div>
                </>
              )}
            </section>
          );
        })}

        {props.editable &&
          (adding ? (
            <form
              className="space-y-2 rounded-2xl bg-surface p-3 ring-1 ring-line"
              onSubmit={(e) => {
                e.preventDefault();
                if (!adding.name.trim()) return;
                const audience = adding.audience ?? (namedForColdCalls(adding.name) ? "cold" : "enquired");
                void run(
                  "new",
                  [
                    {
                      do: "new",
                      name: adding.name,
                      copy: adding.copy,
                      description: adding.description,
                      ...(props.sales ? { uses: adding.uses } : {}),
                      ...(props.sales && !adding.copy ? { audience } : {}),
                    },
                  ],
                  () => {
                    setAdding(null);
                    props.onSettings();
                  },
                );
              }}
            >
              <p className="text-sm font-semibold text-ink">{COPY.add}</p>
              <input
                autoFocus
                value={adding.name}
                maxLength={SCRIPT_NAME_MAX}
                onChange={(e) => setAdding({ ...adding, name: e.target.value })}
                placeholder={COPY.namePlaceholder}
                aria-label="Role name"
                className={field}
              />
              <textarea
                value={adding.description}
                maxLength={DESCRIPTION_MAX}
                rows={2}
                onChange={(e) => setAdding({ ...adding, description: e.target.value })}
                placeholder={COPY.descriptionPlaceholder}
                aria-label="Role description"
                className={clsx(field, "resize-none")}
              />
              <div className="flex gap-1 rounded-full bg-canvas p-0.5 text-[11.5px] font-medium">
                {[false, true].map((copy) => (
                  <button
                    key={String(copy)}
                    type="button"
                    aria-pressed={adding.copy === copy}
                    onClick={() => setAdding({ ...adding, copy })}
                    className={clsx(
                      "flex-1 rounded-full px-2 py-1",
                      adding.copy === copy ? "bg-surface text-ink ring-1 ring-line" : "text-ink-2",
                    )}
                  >
                    {copy ? "Copy the open role" : "Start blank"}
                  </button>
                ))}
              </div>
              {props.sales && !adding.copy && (
                <div className="flex gap-1 rounded-full bg-canvas p-0.5 text-[11.5px] font-medium">
                  {CALL_AUDIENCES.map((a) => {
                    const on = (adding.audience ?? (namedForColdCalls(adding.name) ? "cold" : "enquired")) === a;
                    return (
                      <button
                        key={a}
                        type="button"
                        aria-pressed={on}
                        title={CALL_SETUP_COPY.audiences[a][1]}
                        onClick={() => setAdding({ ...adding, audience: a })}
                        className={clsx("flex-1 rounded-full px-2 py-1", on ? "bg-surface text-ink ring-1 ring-line" : "text-ink-2")}
                      >
                        {CALL_SETUP_COPY.audiences[a][0]}
                      </button>
                    );
                  })}
                </div>
              )}
              {props.sales && (
                <UsesPicker held={[]} picked={adding.uses} whose={whose(null)} onPick={(uses) => setAdding({ ...adding, uses })} />
              )}
              <div className="flex justify-end gap-1.5">
                <button type="button" className={quiet} onClick={() => setAdding(null)}>
                  Cancel
                </button>
                <button type="submit" className={solid} disabled={busy !== null || !adding.name.trim()}>
                  {busy === "new" ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Plus className="size-3" aria-hidden />}
                  Add role
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setAdding({ name: "", description: "", uses: [], copy: false, audience: null });
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line px-3 py-3 text-[13px] font-medium text-ink-2 hover:border-ink-2 hover:text-ink"
            >
              <Plus className="size-4" aria-hidden />
              {COPY.add}
            </button>
          ))}
      </div>
    </aside>
  );
}
