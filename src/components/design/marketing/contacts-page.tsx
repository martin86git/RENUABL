"use client";

import { Check, FileSpreadsheet, Folder, Loader2, Pencil, Search, Trash2, Upload, UserPlus, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, cn } from "@/components/ui/primitives";
import {
  CONSENT_KINDS,
  CONSENT_WORDS,
  CONTACT_FIELDS,
  FIELD_LABELS,
  contactName,
  notEmailedBecause,
  type ColumnMap,
  type ConsentKind,
} from "@/lib/domain/marketing/contacts";
import {
  changeContacts,
  checkSheet,
  importSheet,
  loadContacts,
  type CheckedSheet,
  type ContactsView,
  type ImportedFile,
} from "@/lib/services/marketing";
import { AddEmails } from "./add-emails";
import { CrmImport } from "./crm-import";
import { ListsDrawer } from "./lists-drawer";

const box = "rounded-2xl bg-surface p-5 shadow-[var(--shadow-soft)]";
const field = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[14px] outline-none focus:border-ink/40";
const n = (v: number) => v.toLocaleString("en-AU");
/** A button in the bar over the list. */
export const barButton =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[13px] font-medium hover:border-ink/40 disabled:cursor-default disabled:text-muted disabled:hover:border-line";

/** The business's marketing contacts: bring in its customers or a sheet, sort into lists, record consent. */
export function MarketingContactsPage() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<string | null>(null);
  const [file, setFile] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [view, setView] = useState<ContactsView | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const refresh = useCallback(async () => {
    const r = await loadContacts({ q, list, file, offset });
    if (!r.ok) return setProblem(r.message);
    setProblem(null);
    setView(r);
  }, [q, list, file, offset]);

  useEffect(() => {
    const t = setTimeout(refresh, 250);
    return () => clearTimeout(t);
  }, [refresh]);

  const c = view?.counts;
  const openFile = view?.imports.find((f) => f.id === file);
  const openList = view?.lists.find((l) => l.id === list);
  const show = (next: { list?: string; file?: string }) => (
    setList(next.list ?? null),
    setFile(next.file ?? null),
    setOffset(0),
    setPicked(new Set())
  );
  return (
    <div>
      <h1 className="text-[20px] font-semibold tracking-tight">Marketing contacts</h1>
      <p className="text-[12px] text-muted">
        Only contacts with express or inferred consent, not unsubscribed or bounced, can be emailed. Nothing is sent from this page.
      </p>

      <div className={cn(box, "relative mt-4 flex flex-wrap items-center gap-2 px-4 py-2.5")}>
        {c && (
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-muted">
            {(
              [
                ["contacts", c.total],
                ["can be emailed", c.emailable],
                ["consent not checked", c.unknown],
                ["unsubscribed", c.unsubscribed],
                ["bounced", c.bounced],
              ] as const
            ).map(([label, v], i) => (
              <div key={label} className="flex items-baseline gap-1.5">
                <dd className={cn("font-mono text-[15px] text-ink tabular-nums", i === 1 && "text-sun-line-ink")}>{n(v)}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
        )}
        <div className="flex-1" />
        <CrmImport onDone={refresh} />
        <ImportCard onDone={refresh} />
      </div>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <ListsDrawer
          view={view}
          list={list}
          file={file}
          onEveryone={() => show({})}
          onList={(id) => show({ list: id })}
          onFile={(id) => show({ file: id })}
          onChange={refresh}
        />
        <div className={cn(box, "min-w-0 p-0")}>
          <Opened key={list ?? file ?? "everyone"} view={view} list={openList} file={openFile} onGone={() => show({})} onChange={refresh} />
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5">
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => (setQ(e.target.value), setOffset(0))}
                placeholder="Search email, name, company, mobile, state or source"
                className={cn(field, "h-9 pl-9")}
              />
            </label>
            <span className="text-[13px] text-muted">{view ? `${n(view.total)} shown` : ""}</span>
          </div>
          {picked.size > 0 && view && (
            <BulkBar ids={[...picked]} view={view} list={list} onDone={() => (setPicked(new Set()), refresh())} />
          )}
          {problem && <p className="px-5 py-3 text-[13px] text-danger">{problem}</p>}
          {!view ? (
            <p className="flex items-center gap-2 px-5 py-6 text-[13px] text-muted">
              <Loader2 className="size-4 animate-spin" /> Loading
            </p>
          ) : view.contacts.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-muted">
              No contacts
              {q
                ? " match"
                : list
                  ? " on this list yet. Add emails above, or pick contacts under Everyone and add them"
                  : file
                    ? " left from this sheet"
                    : " yet. Import a sheet above"}
              .
            </p>
          ) : (
            <div className="max-h-[calc(100dvh-24rem)] min-h-[18rem] overflow-auto overscroll-contain">
              <table className="w-full text-left text-[13px]">
                <thead className="sticky top-0 z-10 bg-surface text-[12px] text-muted shadow-[inset_0_-1px_0_var(--line)]">
                  <tr>
                    <th className="w-10 px-5 py-2">
                      <input
                        type="checkbox"
                        aria-label="Pick every contact shown"
                        checked={view.contacts.every((x) => picked.has(x.id))}
                        onChange={(e) => setPicked(e.target.checked ? new Set([...picked, ...view.contacts.map((x) => x.id)]) : new Set())}
                      />
                    </th>
                    <th className="py-2 pr-4 font-normal">Contact</th>
                    <th className="py-2 pr-4 font-normal">Company</th>
                    <th className="py-2 pr-4 font-normal">Mobile</th>
                    <th className="py-2 pr-4 font-normal">State</th>
                    <th className="py-2 pr-4 font-normal">Consent</th>
                    <th className="py-2 pr-4 font-normal">Source</th>
                    <th className="py-2 pr-5 font-normal">Lists</th>
                  </tr>
                </thead>
                <tbody>
                  {view.contacts.map((x) => {
                    const why = notEmailedBecause(x);
                    return (
                      <tr key={x.id} className="border-b border-line last:border-0 hover:bg-canvas/60">
                        <td className="px-5 py-2.5">
                          <input
                            type="checkbox"
                            aria-label={`Pick ${x.email}`}
                            checked={picked.has(x.id)}
                            onChange={(e) => {
                              const next = new Set(picked);
                              if (e.target.checked) next.add(x.id);
                              else next.delete(x.id);
                              setPicked(next);
                            }}
                          />
                        </td>
                        <td className="py-2.5 pr-4">
                          <p className="font-medium">{contactName(x)}</p>
                          <p className="text-muted">{x.email}</p>
                        </td>
                        <td className="py-2.5 pr-4">{x.company ?? "--"}</td>
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          {x.mobile ? (
                            <a href={`tel:${x.mobile}`} className="font-mono text-[12px] hover:underline">
                              {mobileWords(x.mobile)}
                            </a>
                          ) : x.phone ? (
                            <span className="font-mono text-[12px] text-muted" title="Other phone">
                              {x.phone}
                            </span>
                          ) : (
                            "--"
                          )}
                        </td>
                        <td className="py-2.5 pr-4">{x.state ?? "--"}</td>
                        <td className="py-2.5 pr-4">
                          <span className={cn(why ? "text-muted" : "text-positive")} title={x.consentNote ?? undefined}>
                            {why ?? CONSENT_WORDS[x.consent].label}
                          </span>
                        </td>
                        <td className="max-w-[14rem] truncate py-2.5 pr-4 text-muted">{x.source}</td>
                        <td className="py-2.5 pr-5 text-muted">
                          {x.lists
                            .map((id) => view.lists.find((l) => l.id === id)?.name)
                            .filter(Boolean)
                            .join(", ") || "--"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {view && view.total > 50 && (
            <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3 text-[13px]">
              <span className="text-muted">
                {n(offset + 1)}–{n(Math.min(offset + 50, view.total))} of {n(view.total)}
              </span>
              <Button size="sm" variant="secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 50))}>
                Back
              </Button>
              <Button size="sm" variant="secondary" disabled={offset + 50 >= view.total} onClick={() => setOffset(offset + 50)}>
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** +61412345678 as 0412 345 678; anything else as kept. */
const mobileWords = (m: string) => (/^\+614\d{8}$/.test(m) ? `0${m.slice(3, 6)} ${m.slice(6, 9)} ${m.slice(9)}` : m);

const dayWords = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Melbourne" });

/**
 * What is open, over its contacts: Everyone, a list or an imported sheet, with how many it holds and what can be
 * done to it (a list: add emails, rename, remove; a sheet: rename).
 */
function Opened({
  view,
  list,
  file,
  onGone,
  onChange,
}: {
  view: ContactsView | null;
  list: ContactsView["lists"][number] | undefined;
  file: ImportedFile | undefined;
  onGone: () => void;
  onChange: () => void;
}) {
  const [name, setName] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const title = list?.name ?? file?.fileName ?? "Everyone";
  const round = "tap-area grid size-8 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink";

  async function rename() {
    const r = await changeContacts(list ? { do: "rename-list", list: list.id, name } : { do: "rename-import", import: file?.id, name });
    if (!r.ok) return setMsg(list ? "That name didn't save. Another list may already have it." : r.message);
    setMsg(null);
    setName(null);
    onChange();
  }
  async function remove() {
    if (!list || !confirm(`Remove the list "${list.name}"? Its contacts stay.`)) return;
    await changeContacts({ do: "delete-list", list: list.id });
    onGone();
    onChange();
  }

  return (
    <div className="border-b border-line px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-canvas text-muted">
          {list ? <Folder className="size-4" /> : file ? <FileSpreadsheet className="size-4" /> : <Users className="size-4" />}
        </span>
        {name !== null ? (
          <form
            className="flex min-w-0 flex-1 items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) void rename();
            }}
          >
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setName(null)}
              aria-label="Name"
              className={cn(field, "h-9 max-w-md")}
            />
            <Button size="sm" type="submit" disabled={!name.trim()}>
              Save
            </Button>
            <button type="button" aria-label="Cancel" onClick={() => setName(null)} className="text-muted hover:text-ink">
              <X className="size-4" />
            </button>
          </form>
        ) : (
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-semibold tracking-tight">{title}</h2>
            <p className="text-[12px] text-muted">
              {list ? (
                <>
                  {n(list.members)} contact{list.members === 1 ? "" : "s"} · {n(list.emailable)} can be emailed
                </>
              ) : file ? (
                <>
                  Imported {dayWords(file.at)} by {file.by} · {CONSENT_WORDS[file.consent].label} ·{" "}
                  {n(file.contacts || file.added + file.updated)} contacts
                  {file.contacts > 0 && <> · {n(file.withMobile)} with a mobile</>}
                </>
              ) : view ? (
                <>
                  Every contact you hold · {n(view.counts.emailable)} of {n(view.counts.total)} can be emailed
                </>
              ) : (
                "Every contact you hold"
              )}
            </p>
          </div>
        )}
        {name === null && list && (
          <button onClick={() => setAdding(!adding)} aria-expanded={adding} className={cn(barButton, adding && "border-ink/40")}>
            <UserPlus className="size-4" />
            Add emails
          </button>
        )}
        {name === null && (list || file) && (
          <button aria-label={`Rename ${title}`} title="Rename" onClick={() => setName(title)} className={round}>
            <Pencil className="size-3.5" />
          </button>
        )}
        {name === null && list && (
          <button aria-label={`Remove the list ${title}`} title="Remove list (its contacts stay)" onClick={remove} className={round}>
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
      {msg && <p className="mt-2 text-[12px] text-danger">{msg}</p>}
      {list && adding && (
        <div className="mt-3">
          <AddEmails listId={list.id} listName={list.name} onDone={onChange} onClose={() => setAdding(false)} />
        </div>
      )}
    </div>
  );
}

function BulkBar({ ids, view, list, onDone }: { ids: string[]; view: ContactsView; list: string | null; onDone: () => void }) {
  const [target, setTarget] = useState("");
  const [consent, setConsent] = useState<ConsentKind | "">("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  async function run(body: Record<string, unknown>) {
    const r = await changeContacts(body);
    if (!r.ok) return setMsg(r.message);
    setMsg(null);
    onDone();
  }
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-sun/40 px-5 py-3 text-[13px]">
      <span className="font-medium">{ids.length} picked</span>
      <select value={target} onChange={(e) => setTarget(e.target.value)} className={cn(field, "h-9 w-auto")}>
        <option value="">Add to a list…</option>
        {view.lists.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
      <Button size="sm" variant="secondary" disabled={!target} onClick={() => run({ do: "add", list: target, ids })}>
        Add
      </Button>
      {list && (
        <Button size="sm" variant="secondary" onClick={() => run({ do: "remove", list, ids })}>
          Take off this list
        </Button>
      )}
      <span className="mx-1 h-5 w-px bg-line" />
      <select value={consent} onChange={(e) => setConsent(e.target.value as ConsentKind)} className={cn(field, "h-9 w-auto")}>
        <option value="">Set consent…</option>
        {CONSENT_KINDS.map((k) => (
          <option key={k} value={k}>
            {CONSENT_WORDS[k].label}
          </option>
        ))}
      </select>
      {consent && (consent === "express" || consent === "inferred") && (
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="How they consented" className={cn(field, "h-9 w-64")} />
      )}
      <Button size="sm" variant="secondary" disabled={!consent} onClick={() => run({ do: "consent", ids, consent, note })}>
        Set
      </Button>
      {msg && <span className="text-danger">{msg}</span>}
    </div>
  );
}

function ImportCard({ onDone }: { onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [sheet, setSheet] = useState<CheckedSheet | null>(null);
  const [map, setMap] = useState<ColumnMap | null>(null);
  const [source, setSource] = useState("");
  const [consent, setConsent] = useState<ConsentKind>("unknown");
  const [note, setNote] = useState("");
  const [list, setList] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function pick(f: File | null) {
    setFile(f);
    setSheet(null);
    setMsg(null);
    if (!f) return;
    setBusy(true);
    const r = await checkSheet(f);
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.message });
    setSheet(r);
    setMap(r.map);
    setSource((s) => s || f.name.replace(/\.(xlsx|csv|txt)$/i, ""));
  }

  async function run() {
    if (!file || !map) return;
    setBusy(true);
    const r = await importSheet(file, { map, source, consent, consentNote: note, list });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.message });
    setMsg({
      ok: true,
      text: `Imported: ${n(r.added)} new, ${n(r.updated)} already held, ${n(r.skipped)} rows skipped. Nobody was emailed.`,
    });
    setFile(null);
    setSheet(null);
    if (input.current) input.current.value = "";
    onDone();
  }

  return (
    <>
      <label
        title="An Excel (.xlsx) or CSV sheet with a header row. One contact per email; contacts already held only gain blanks."
        className={cn(barButton, "cursor-pointer")}
      >
        {busy && !sheet ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
        {file ? file.name : "Import a sheet"}
        <input ref={input} type="file" accept=".xlsx,.csv,.txt" className="sr-only" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      </label>

      {sheet && map && (
        <div className="order-last basis-full space-y-5 border-t border-line px-2 pt-4 pb-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] text-muted">
              <span className="font-medium text-ink">{file?.name}</span> · {n(sheet.rows)} rows. Check which column holds each field.
            </p>
            <button
              type="button"
              aria-label="Cancel the import"
              onClick={() => (setFile(null), setSheet(null), input.current && (input.current.value = ""))}
              className="text-muted hover:text-ink"
            >
              <X className="size-4" />
            </button>
          </div>
          <p className="text-[13px] text-muted">{n(sheet.rows)} rows. Check which column holds each field.</p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CONTACT_FIELDS.map((f) => (
              <label key={f} className="text-[12px] text-muted">
                {FIELD_LABELS[f]}
                {f === "email" && " *"}
                <select
                  value={map[f]}
                  onChange={(e) => setMap({ ...map, [f]: Number(e.target.value) })}
                  className={cn(field, "mt-1 h-9 text-ink")}
                >
                  <option value={-1}>Not in the sheet</option>
                  {sheet.header.map((h, i) => (
                    <option key={i} value={i}>
                      {h || `Column ${i + 1}`}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-[12px]">
              <thead className="bg-canvas text-muted">
                <tr>
                  {sheet.header.map((h, i) => (
                    <th key={i} className="px-3 py-1.5 text-left font-normal whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sheet.sample.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    {r.map((cell, j) => (
                      <td key={j} className="max-w-[12rem] truncate px-3 py-1.5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-[12px] text-muted">
              Where they came from *
              <input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g. Solar installers list, bought Nov 2026"
                className={cn(field, "mt-1 text-ink")}
              />
            </label>
            <label className="text-[12px] text-muted">
              Add them to a list (optional)
              <input
                value={list}
                onChange={(e) => setList(e.target.value)}
                placeholder="A list's name; made if new"
                className={cn(field, "mt-1 text-ink")}
              />
            </label>
          </div>

          <fieldset>
            <legend className="text-[12px] text-muted">What consent do they give to be emailed? *</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {CONSENT_KINDS.map((k) => (
                <label
                  key={k}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-xl border p-3",
                    consent === k ? "border-ink" : "border-line hover:border-ink/40",
                  )}
                >
                  <input type="radio" name="consent" checked={consent === k} onChange={() => setConsent(k)} className="mt-1" />
                  <span>
                    <span className="text-[13px] font-medium">{CONSENT_WORDS[k].label}</span>
                    <span className="block text-[12px] text-muted">{CONSENT_WORDS[k].help}</span>
                  </span>
                </label>
              ))}
            </div>
            {(consent === "express" || consent === "inferred") && (
              <label className="mt-3 block text-[12px] text-muted">
                How they consented * (kept with each contact, to show if asked)
                <input value={note} onChange={(e) => setNote(e.target.value)} className={cn(field, "mt-1 text-ink")} />
              </label>
            )}
            <p className="mt-2 text-[12px] text-muted">
              A bought list rarely carries consent to be emailed. If unsure, import as Not checked: they are kept, never emailed, and can be
              set later.
            </p>
          </fieldset>

          <div className="flex items-center gap-3">
            <Button onClick={run} disabled={busy || map.email < 0 || !source.trim()}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              Import {n(sheet.contacts)} contact{sheet.contacts === 1 ? "" : "s"}
            </Button>
            {sheet.skipped > 0 && (
              <span className="text-[13px] text-muted">{n(sheet.skipped)} rows will be skipped (no email, a bad one, or a repeat).</span>
            )}
            {map.email < 0 && <span className="text-[13px] text-danger">Choose the email column.</span>}
          </div>
        </div>
      )}
      {msg && <p className={cn("order-last basis-full px-1 text-[12px]", msg.ok ? "text-positive" : "text-danger")}>{msg.text}</p>}
    </>
  );
}
