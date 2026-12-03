"use client";

import { FileSpreadsheet, Folder, FolderOpen, Plus, Search, Users, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/components/ui/primitives";
import { changeContacts, type ContactsView } from "@/lib/services/marketing";

const n = (v: number) => v.toLocaleString("en-AU");
/** From this many lists and sheets together, a box to find one by name. */
const FIND_FROM = 9;
const byName = (a: string, b: string) => a.localeCompare(b, "en-AU", { numeric: true, sensitivity: "base" });

/**
 * Where the business's lists are filed: Everyone, its lists by name, then the sheets it imported, one row each
 * with how many contacts it holds. Picking a row shows its contacts beside it.
 */
export function ListsDrawer({
  view,
  list,
  file,
  onEveryone,
  onList,
  onFile,
  onChange,
}: {
  view: ContactsView | null;
  list: string | null;
  file: string | null;
  onEveryone: () => void;
  onList: (id: string) => void;
  onFile: (id: string) => void;
  onChange: () => void;
}) {
  const [find, setFind] = useState("");
  const [naming, setNaming] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const lists = view?.lists ?? [];
  const files = view?.imports ?? [];
  const words = find.trim().toLowerCase();
  const has = (name: string) => !words || name.toLowerCase().includes(words);
  const shownLists = lists.filter((l) => has(l.name)).sort((a, b) => byName(a.name, b.name));
  const shownFiles = files.filter((f) => has(f.fileName));

  async function add() {
    const r = await changeContacts({ do: "new-list", name: naming });
    if (!r.ok) return setMsg(r.message);
    setMsg(null);
    setNaming(null);
    onChange();
    if (r.id) onList(r.id);
  }

  return (
    <nav
      aria-label="Lists"
      className="max-h-72 self-start overflow-auto overscroll-contain rounded-2xl bg-surface p-2 shadow-[var(--shadow-soft)] lg:max-h-[calc(100dvh-15rem)]"
    >
      <Row on={!list && !file} icon={<Users className="size-4" />} name="Everyone" count={view?.counts.total} onClick={onEveryone} />

      {lists.length + files.length >= FIND_FROM && (
        <label className="relative mt-2 block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted" />
          <input
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Find a list"
            className="h-8 w-full rounded-lg border border-line bg-surface pr-2 pl-8 text-[13px] outline-none focus:border-ink/40"
          />
        </label>
      )}

      <Heading label="Lists" count={lists.length}>
        <button
          aria-label="New list"
          title="New list"
          onClick={() => setNaming(naming === null ? "" : null)}
          className="tap-area ml-auto grid size-6 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink"
        >
          <Plus className="size-3.5" />
        </button>
      </Heading>
      {naming !== null && (
        <form
          className="mb-1 flex items-center gap-1.5 px-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (naming.trim()) void add();
          }}
        >
          <input
            autoFocus
            value={naming}
            onChange={(e) => setNaming(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setNaming(null)}
            placeholder="List name, then Enter"
            aria-label="New list's name"
            className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 text-[13px] outline-none focus:border-ink/40"
          />
          <button type="button" aria-label="Cancel" onClick={() => setNaming(null)} className="text-muted hover:text-ink">
            <X className="size-4" />
          </button>
        </form>
      )}
      {msg && <p className="px-2.5 pb-1 text-[12px] text-danger">{msg}</p>}
      {shownLists.map((l) => (
        <Row
          key={l.id}
          on={list === l.id}
          icon={list === l.id ? <FolderOpen className="size-4" /> : <Folder className="size-4" />}
          name={l.name}
          count={l.members}
          onClick={() => onList(l.id)}
        />
      ))}
      {view && lists.length === 0 && naming === null && (
        <p className="px-2.5 pb-1 text-[12px] text-muted">No lists yet. A list is a group of contacts you send a campaign to.</p>
      )}
      {words && lists.length > 0 && shownLists.length === 0 && <p className="px-2.5 pb-1 text-[12px] text-muted">No list by that name.</p>}

      {files.length > 0 && (
        <>
          <Heading label="Imported sheets" count={files.length} />
          {shownFiles.map((f) => (
            <Row
              key={f.id}
              on={file === f.id}
              icon={<FileSpreadsheet className="size-4" />}
              name={f.fileName}
              count={f.contacts || f.added + f.updated}
              onClick={() => onFile(f.id)}
            />
          ))}
        </>
      )}
    </nav>
  );
}

function Heading({ label, count, children }: { label: string; count: number; children?: ReactNode }) {
  return (
    <p className="mt-3 flex items-center gap-1.5 px-2.5 pb-1 text-[11px] font-medium tracking-[0.08em] text-muted uppercase">
      {label}
      {count > 0 && <span className="font-mono tracking-normal">{count}</span>}
      {children}
    </p>
  );
}

function Row({ on, icon, name, count, onClick }: { on: boolean; icon: ReactNode; name: string; count?: number; onClick: () => void }) {
  return (
    <button
      aria-current={on || undefined}
      title={name}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px]",
        on ? "bg-canvas font-medium shadow-[inset_2px_0_0_var(--sun-line)]" : "hover:bg-canvas/60",
      )}
    >
      <span className={cn("shrink-0", on ? "text-ink" : "text-muted")}>{icon}</span>
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {count !== undefined && <span className="font-mono text-[12px] text-muted tabular-nums">{n(count)}</span>}
    </button>
  );
}
