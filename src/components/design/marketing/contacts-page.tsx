"use client";

import { Check, ChevronDown, FileSpreadsheet, Loader2, Pencil, Search, Upload, X } from "lucide-react";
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
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight">Marketing contacts</h1>
          <p className="text-[12px] text-muted">
            Only contacts with express or inferred consent, not unsubscribed or bounced, can be emailed. Nothing is sent from this page.
          </p>
        </div>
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
      </div>

      <div className={cn(box, "relative mt-4 flex flex-wrap items-center gap-2 px-3 py-2.5")}>
        <ListsBar
          view={view}
          list={list}
          onPick={(id) => (setList(id), setFile(null), setOffset(0), setPicked(new Set()))}
          onChange={refresh}
        />
        <div className="flex-1" />
        <ImportedFiles
          files={view?.imports ?? []}
          open={file}
          onOpen={(id) => (setFile(id), setList(null), setOffset(0), setPicked(new Set()))}
          onChange={refresh}
        />
        <CrmImport onDone={refresh} />
        <ImportCard onDone={refresh} />
      </div>

      <div className={cn(box, "mt-3 p-0")}>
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
          {openFile && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1 text-[12px]">
              <FileSpreadsheet className="size-3.5 text-muted" />
              {openFile.fileName}
              <button aria-label="Show everyone" onClick={() => (setFile(null), setOffset(0))} className="text-muted hover:text-ink">
                <X className="size-3.5" />
              </button>
            </span>
          )}
          <span className="text-[13px] text-muted">{view ? `${n(view.total)} shown` : ""}</span>
        </div>
        {picked.size > 0 && view && <BulkBar ids={[...picked]} view={view} list={list} onDone={() => (setPicked(new Set()), refresh())} />}
        {problem && <p className="px-5 py-3 text-[13px] text-danger">{problem}</p>}
        {!view ? (
          <p className="flex items-center gap-2 px-5 py-6 text-[13px] text-muted">
            <Loader2 className="size-4 animate-spin" /> Loading
          </p>
        ) : view.contacts.length === 0 ? (
          <p className="px-5 py-8 text-center text-[13px] text-muted">No contacts{q || list ? " match" : " yet. Import a sheet above"}.</p>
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
  );
}

/** +61412345678 as 0412 345 678; anything else as kept. */
const mobileWords = (m: string) => (/^\+614\d{8}$/.test(m) ? `0${m.slice(3, 6)} ${m.slice(6, 9)} ${m.slice(9)}` : m);

const dayWords = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "Australia/Melbourne" });

/** The sheets the business imported: open one to see its contacts, or rename it. */
function ImportedFiles({
  files,
  open,
  onOpen,
  onChange,
}: {
  files: ImportedFile[];
  open: string | null;
  onOpen: (id: string | null) => void;
  onChange: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!shown) return;
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setShown(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !editing && setShown(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => (document.removeEventListener("pointerdown", away), document.removeEventListener("keydown", esc));
  }, [shown, editing]);
  if (!files.length) return null;
  async function save(id: string) {
    const r = await changeContacts({ do: "rename-import", import: id, name });
    if (!r.ok) return setMsg(r.message);
    setMsg(null);
    setEditing(null);
    onChange();
  }
  return (
    <div ref={wrap} className="relative">
      <button aria-expanded={shown} onClick={() => setShown(!shown)} className={cn(barButton, shown && "border-ink/40")}>
        <FileSpreadsheet className="size-4 text-muted" />
        Imported lists <span className="font-mono text-[12px] text-muted">{files.length}</span>
        <ChevronDown className={cn("size-3.5 text-muted transition-transform", shown && "rotate-180")} />
      </button>
      {shown && (
        <div className={cn(box, "absolute top-full right-0 z-30 mt-2 w-[min(36rem,calc(100vw-2rem))] p-0")}>
          <p className="border-b border-line px-4 py-2.5 text-[12px] text-muted">Open one to see its contacts; the pencil renames it.</p>
          <ul className="max-h-[22rem] overflow-auto">
            {files.map((f) => (
              <li
                key={f.id}
                className={cn(
                  "flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5 last:border-0",
                  open === f.id && "bg-canvas",
                )}
              >
                <FileSpreadsheet className="size-4 shrink-0 text-muted" />
                {editing === f.id ? (
                  <form
                    className="flex flex-1 items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void save(f.id);
                    }}
                  >
                    <input
                      autoFocus
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                      aria-label="File name"
                      className={cn(field, "h-9 max-w-md")}
                    />
                    <Button size="sm" type="submit" disabled={!name.trim()}>
                      Save
                    </Button>
                    <button type="button" aria-label="Cancel" onClick={() => setEditing(null)} className="text-muted hover:text-ink">
                      <X className="size-4" />
                    </button>
                  </form>
                ) : (
                  <>
                    <button className="min-w-0 flex-1 text-left" onClick={() => (onOpen(open === f.id ? null : f.id), setShown(false))}>
                      <p className="truncate text-[14px] font-medium hover:underline">{f.fileName}</p>
                      <p className="text-[12px] text-muted">
                        {dayWords(f.at)} · {f.by} · {CONSENT_WORDS[f.consent].label}
                      </p>
                    </button>
                    <span className="text-[12px] text-muted">
                      <span className="font-mono text-ink">{n(f.contacts || f.added + f.updated)}</span> contacts
                      {f.contacts > 0 && (
                        <>
                          {" "}
                          · <span className="font-mono text-ink">{n(f.withMobile)}</span> with a mobile
                        </>
                      )}
                    </span>
                    <button
                      aria-label={`Rename ${f.fileName}`}
                      title="Rename"
                      onClick={() => (setEditing(f.id), setName(f.fileName))}
                      className="tap-area grid size-8 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
          {msg && <p className="px-4 pb-3 text-[13px] text-danger">{msg}</p>}
        </div>
      )}
    </div>
  );
}

function ListsBar({
  view,
  list,
  onPick,
  onChange,
}: {
  view: ContactsView | null;
  list: string | null;
  onPick: (id: string | null) => void;
  onChange: () => void;
}) {
  const [naming, setNaming] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const chip = (on: boolean) =>
    cn("h-8 rounded-full border px-3.5 text-[13px]", on ? "border-ink bg-ink text-canvas" : "border-line bg-surface hover:border-ink/40");
  const current = view?.lists.find((l) => l.id === list);
  return (
    <>
      <button className={chip(!list)} onClick={() => onPick(null)}>
        Everyone
      </button>
      {view?.lists.map((l) => (
        <button key={l.id} className={chip(list === l.id)} onClick={() => onPick(l.id)}>
          {l.name} <span className="ml-1 font-mono text-[12px] opacity-70">{n(l.members)}</span>
        </button>
      ))}
      {naming === null ? (
        <button
          className="h-8 rounded-full border border-dashed border-line-strong px-3.5 text-[13px] text-muted hover:text-ink"
          onClick={() => setNaming("")}
        >
          New list
        </button>
      ) : (
        <form
          className="flex items-center gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await changeContacts({ do: "new-list", name: naming });
            if (r.ok) {
              setNaming(null);
              onChange();
            }
          }}
        >
          <input
            autoFocus
            value={naming}
            onChange={(e) => setNaming(e.target.value)}
            placeholder="List name"
            className={cn(field, "h-8 w-44")}
          />
          <Button size="sm" type="submit" disabled={!naming.trim()}>
            Add
          </Button>
          <button type="button" aria-label="Cancel" onClick={() => setNaming(null)} className="text-muted hover:text-ink">
            <X className="size-4" />
          </button>
        </form>
      )}
      {current && (
        <p className="order-last basis-full px-1 text-[12px] text-muted">
          {n(current.members)} in {current.name}, {n(current.emailable)} of them can be emailed.{" "}
          <button
            className="underline underline-offset-4 hover:text-ink"
            onClick={async () => {
              if (!confirm(`Remove the list "${current.name}"? Its contacts stay.`)) return;
              await changeContacts({ do: "delete-list", list: current.id });
              onPick(null);
              onChange();
            }}
          >
            Remove list
          </button>
          {" · "}
          <button
            className="font-medium text-ink underline underline-offset-4"
            onClick={() => setAdding(adding === current.id ? null : current.id)}
          >
            Add emails
          </button>
        </p>
      )}
      {current && adding === current.id && (
        <div className="order-last basis-full">
          <AddEmails listId={current.id} listName={current.name} onDone={onChange} onClose={() => setAdding(null)} />
        </div>
      )}
    </>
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
