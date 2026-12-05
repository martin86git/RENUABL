"use client";

import { useEffect, useState, type KeyboardEvent, type RefObject } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CornerDownLeft, MapPin, Search, SquareKanban, UserRound, X } from "lucide-react";
import { BOX_COMMANDS, CHIP_WORDS, commandOf, readCommand, roofHref, slashList, type BoxCommand } from "@/lib/domain/design/box-commands";
import type { AddressSuggestion } from "@/lib/domain/address";
import { resolveAddress, suggestAddresses } from "@/lib/services/consumer";
import { openDesigner } from "./design-drawer";
import { PHONE_FROM, digitsOf, looksLikePhone, matches } from "@/lib/domain/design/find";
import { listCustomers, listJobs, type CustomerLine, type JobLine } from "@/lib/services/crm";
import { useDealStageLabel } from "./stage-select";
import { SolIcon } from "./sol-icon";

interface Row {
  key: string;
  kind: "command" | "customer" | "deal" | "address" | "sol";
  title: string;
  line: string;
  go: () => void;
}

const MAX_ROWS = 6;

/**
 * Finding from Sol's box (box-commands.ts): a / lists Customer and Deal, picking one makes it a chip over the words, and
 * what is typed then finds that kind (the same matching as Ctrl K's search, find.ts), Enter opening the one lit. The
 * last row always offers to ask Sol the words instead. The business's customers and deals are read once, the first time.
 */
export function useBoxFind(
  text: string,
  setText: (t: string) => void,
  field: RefObject<HTMLTextAreaElement | HTMLInputElement | null>,
  ask: (q: string) => void,
) {
  const router = useRouter();
  const stageWords = useDealStageLabel();
  const [cmd, setCmd] = useState<BoxCommand | null>(null);
  const [at, setAt] = useState(0);
  const [data, setData] = useState<{ customers: CustomerLine[]; jobs: JobLine[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const slash = cmd ? null : slashList(text);
  const wanted = Boolean(cmd || slash);
  // Google's address list for /address, asked a moment after typing stops; one sign-in session for Google's billing.
  const [places, setPlaces] = useState<{ for: string; list: AddressSuggestion[] } | null>(null);
  const [placing, setPlacing] = useState<string | null>(null);
  const [session] = useState(() => Math.random().toString(36).slice(2));
  const typedAddress = cmd === "address" ? text.trim() : "";
  useEffect(() => {
    if (typedAddress.length < 3) return;
    const stop = new AbortController();
    const t = window.setTimeout(() => {
      void suggestAddresses(typedAddress, session, stop.signal).then((r) => {
        if (!stop.signal.aborted) setPlaces({ for: typedAddress, list: r.suggestions });
      });
    }, 220);
    return () => {
      window.clearTimeout(t);
      stop.abort();
    };
  }, [typedAddress, session]);

  useEffect(() => {
    if (!wanted || data) return;
    let gone = false;
    void Promise.all([listCustomers(), listJobs()]).then(([c, j]) => {
      if (gone) return;
      if (!c.ok || !j.ok) return setFailed(true);
      setData({ customers: c.customers, jobs: j.jobs });
    });
    return () => {
      gone = true;
    };
  }, [wanted, data]);

  const start = (id: BoxCommand, rest = "") => {
    setCmd(id);
    setText(rest);
    setAt(0);
    field.current?.focus();
  };
  const stop = () => {
    setCmd(null);
    setAt(0);
  };
  const open = (href: string) => {
    stop();
    setText("");
    router.push(href);
  };

  const typed = text.trim();
  const designAt = async (s: AddressSuggestion) => {
    setPlacing(s.id);
    const a = await resolveAddress(s.id, session);
    setPlacing(null);
    if (!a || typeof a.lat !== "number" || typeof a.lng !== "number") return setPlaces({ for: typed, list: [] });
    stop();
    setText("");
    openDesigner(roofHref({ ...a, lat: a.lat, lng: a.lng }), router);
  };
  const phone = cmd !== "address" && looksLikePhone(typed);
  const ready = phone ? digitsOf(typed).length >= PHONE_FROM : typed.length >= 2;
  let rows: Row[] = [];
  if (slash) {
    rows = slash.map((id) => {
      const c = commandOf(id);
      return { key: `cmd:${id}`, kind: "command", title: `/${c.words[0]}`, line: c.what, go: () => start(id) };
    });
  } else if (cmd === "address") {
    rows = (places && typed.length >= 3 ? places.list : []).slice(0, MAX_ROWS).map((p) => ({
      key: `a:${p.id}`,
      kind: "address",
      title: p.main,
      line: placing === p.id ? "Opening the designer…" : p.secondary,
      go: () => void designAt(p),
    }));
  } else if (cmd && data && ready) {
    if (cmd === "customer")
      rows = data.customers
        .filter((c) => matches({ words: [c.name, c.email, c.address], phone: c.phone }, typed))
        .slice(0, MAX_ROWS)
        .map((c) => ({
          key: `c:${c.id}`,
          kind: "customer",
          title: c.name,
          line: [c.phone, c.address].filter(Boolean).join(" · "),
          go: () => open(`/design/customers/${c.id}`),
        }));
    else
      rows = data.jobs
        .filter((j) => {
          const owner = data.customers.find((c) => c.id === j.customerId);
          return matches({ words: [j.customerName, j.title, j.address], phone: owner?.phone }, typed);
        })
        .slice(0, MAX_ROWS)
        .map((j) => ({
          key: `d:${j.id}`,
          kind: "deal",
          title: `${j.customerName} · ${j.title}`,
          line: [stageWords(j), j.address].filter(Boolean).join(" · "),
          go: () => open(`/design/deals/${j.id}`),
        }));
  }
  if (cmd && cmd !== "address" && ready && !phone) {
    const words = `${commandOf(cmd).words[0]} ${typed}`;
    rows.push({
      key: "sol",
      kind: "sol",
      title: `Ask Sol: “${words}”`,
      line: "Ask it as a question instead",
      go: () => {
        stop();
        setText("");
        ask(words);
      },
    });
  }
  const chosen = Math.min(at, Math.max(0, rows.length - 1));
  const finding = Boolean(cmd);

  return {
    /** True while the box finds rather than asks Sol (a command chosen), or the / list is open. */
    finding,
    listing: Boolean(slash),
    /** The value changed: "customer Michae" or "/deal " becomes the chip and its words. */
    changed(value: string) {
      setAt(0);
      if (cmd) return;
      const read = readCommand(value);
      if (read) start(read.command, read.rest);
    },
    /** Ctrl K: the box with its / list open. */
    begin() {
      stop();
      setText("/");
      field.current?.focus();
    },
    /** True when the key was the find's to act on. */
    key(e: KeyboardEvent): boolean {
      if (!cmd && !slash) return false;
      if (e.key === "ArrowDown" && rows.length) {
        e.preventDefault();
        setAt(Math.min(chosen + 1, rows.length - 1));
        return true;
      }
      if (e.key === "ArrowUp" && rows.length) {
        e.preventDefault();
        setAt(Math.max(chosen - 1, 0));
        return true;
      }
      if ((e.key === "Enter" && !e.shiftKey) || (e.key === "Tab" && slash)) {
        e.preventDefault();
        rows[chosen]?.go();
        return true;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (cmd) stop();
        else setText("");
        return true;
      }
      // Backspace in an empty box takes the chip away, as a mail app's address chips do.
      if (e.key === "Backspace" && cmd && !text) {
        e.preventDefault();
        stop();
        return true;
      }
      return false;
    },
    chip: cmd ? (
      <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-ink py-1 pl-2.5 pr-1 text-[12.5px] font-medium text-white">
        <Search className="size-3.5 text-sun-line" aria-hidden />
        {CHIP_WORDS[cmd]}
        <button
          type="button"
          onClick={() => {
            stop();
            field.current?.focus();
          }}
          aria-label="Stop finding and ask Sol instead"
          className="grid size-5 place-items-center rounded-full hover:bg-white/15"
        >
          <X className="size-3" aria-hidden />
        </button>
      </span>
    ) : null,
    placeholder: cmd
      ? cmd === "customer"
        ? "Their name, number as it rings, email or address"
        : cmd === "address"
          ? "The street address of the roof"
          : "The customer, what it is, or where"
      : null,
    panel:
      slash || cmd ? (
        <div className="mt-2 rounded-2xl bg-canvas p-1.5" role="listbox" aria-label={slash ? "Commands" : "Found"}>
          {cmd && rows.filter((r) => r.kind !== "sol").length === 0 && (
            <p className="px-3 py-2 text-[13px] text-muted">
              {cmd === "address"
                ? typed.length < 3
                  ? "Start typing the street address, then pick it from the list."
                  : !places || places.for !== typed
                    ? "Looking it up…"
                    : "No address found. Check the street and suburb, or the address search may not be connected here."
                : failed
                  ? "The search couldn't be read just now. Try again."
                  : !ready
                    ? phone
                      ? "Keep typing the number: it starts matching from the fourth digit."
                      : `Start typing to find a ${commandOf(cmd).label.toLowerCase()}.`
                    : !data
                      ? "Searching…"
                      : "Nothing matches that."}
            </p>
          )}
          {rows.map((r, n) => {
            const Icon =
              r.kind === "customer"
                ? UserRound
                : r.kind === "deal"
                  ? SquareKanban
                  : r.kind === "address"
                    ? MapPin
                    : r.kind === "sol"
                      ? SolIcon
                      : Search;
            const on = n === chosen;
            return (
              <button
                key={r.key}
                type="button"
                role="option"
                aria-selected={on}
                onMouseEnter={() => setAt(n)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={r.go}
                className={clsx(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13.5px]",
                  on ? "bg-ink text-white" : "text-ink hover:bg-surface",
                )}
              >
                <Icon
                  className={clsx("size-4 shrink-0", !on && (r.kind === "sol" || r.kind === "command") && "text-sun-line")}
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className={clsx("block truncate", r.kind === "command" ? "font-mono text-[13px]" : "font-medium")}>{r.title}</span>
                  {r.line && <span className={clsx("block truncate text-xs", on ? "text-white/70" : "text-muted")}>{r.line}</span>}
                </span>
                {on && <CornerDownLeft className="size-4 shrink-0 opacity-70" aria-hidden />}
              </button>
            );
          })}
          {slash && (
            <p className="px-3 pb-1 pt-1.5 text-[11.5px] text-muted">
              Or keep typing to ask Sol. {BOX_COMMANDS.length > 1 && "↑ ↓ to choose, Enter to pick."}
            </p>
          )}
        </div>
      ) : null,
  };
}
