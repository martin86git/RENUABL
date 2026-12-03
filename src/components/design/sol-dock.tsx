"use client";

import { flushSync } from "react-dom";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import type { SolState } from "@/lib/domain/design/sol";
import {
  SOL_ASK,
  SOL_CHANGED,
  SOL_DRAFT,
  DEAL_SOL_STATE,
  DEAL_SOL_TOGGLE,
  SOL_INDUCTION,
  SOL_STATE,
  SOL_TOGGLE,
  TODAY_FIRST,
  loadSol,
  toggleSolHere,
  type SolAsk,
  type SolDraft,
} from "@/lib/services/sol";
import { SOL_PANEL, solPanelWidth } from "@/lib/domain/design/sol-panel";
import { SolChat } from "./sol-chat";
import { SolMark } from "./sol-sun";
import { SolSpark, SunBrainLines } from "./sol-icon";
import { SolFan } from "./sol-fan";

/** The page makes room for the panel on a wide screen (`html.sol-docked`, globals.css); kept for this tab. */
const OPEN_CLASS = "sol-docked";
const OPEN_KEY = "renuabl.design.sol-dock";
/** How often the rail asks for Sol's count (and so says any reminder now due). */
const EVERY_MS = 60_000;

/**
 * Sol's panel down the right of every page (31 Oct 2026, as Primero's Lance): opened from his round in the nav (or
 * anything that says `SOL_TOGGLE`), the same conversation as Sol's own page. A question said with `SOL_ASK` (the
 * search's "Ask Sol") opens it and is asked there. On a wide screen the page narrows to make room for it rather than
 * being covered; on a phone it covers the page. Escape closes it.
 */
export function SolDock() {
  const [open, setOpen] = useState(false);
  // Minimised (19 Nov 2026, Martin: "the ability to minimize the sol drawer, with a little tab sticking out for me to
  // re-engage it"): the panel slides away but stays open, so an answer on its way and the box's words are kept, and a
  // tab with his sun stands out of the right edge to bring it back. Anything that opens him brings it back too.
  const [tucked, setTucked] = useState(false);
  const shown = open && !tucked;
  const [question, setQuestion] = useState<{ id: number; text: string; shown?: string } | null>(null);
  const [draft, setDraft] = useState<(SolDraft & { id: number }) | null>(null);
  useEffect(() => {
    const toggle = () => {
      setTucked(false);
      setOpen((o) => !o);
    };
    const asked = (e: Event) => {
      const said = (e as CustomEvent<SolAsk>).detail;
      const text = String((typeof said === "string" ? said : said?.text) ?? "").trim();
      if (!text) return;
      const shown = typeof said === "object" && said?.shown ? said.shown : undefined;
      setQuestion({ id: Date.now(), text, ...(shown ? { shown } : {}) });
      setTucked(false);
      setOpen(true);
    };
    // His introduction (sol-induction.ts): the panel opens, and the chat shows it while it is still to do.
    const induct = () => {
      setTucked(false);
      setOpen(true);
    };
    // Words begun in a small box elsewhere: the panel opens with them in its box, focused at once (inside the same key
    // press, so a phone keeps its keyboard up), to be finished and sent there.
    const drafted = (e: Event) => {
      const d = (e as CustomEvent<SolDraft>).detail;
      if (!d) return;
      flushSync(() => {
        setDraft({ ...d, id: Date.now() });
        setTucked(false);
        setOpen(true);
      });
      const box = document.querySelector<HTMLTextAreaElement>(".sol-panel textarea");
      if (box) {
        box.focus({ preventScroll: true });
        const end = box.value.length;
        box.setSelectionRange(end, end);
      }
    };
    window.addEventListener(SOL_TOGGLE, toggle);
    window.addEventListener(SOL_DRAFT, drafted);
    window.addEventListener(SOL_ASK, asked);
    window.addEventListener(SOL_INDUCTION, induct);
    return () => {
      window.removeEventListener(SOL_TOGGLE, toggle);
      window.removeEventListener(SOL_DRAFT, drafted);
      window.removeEventListener(SOL_ASK, asked);
      window.removeEventListener(SOL_INDUCTION, induct);
    };
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(SOL_STATE, { detail: open }));
  }, [open]);
  useEffect(() => {
    try {
      if (sessionStorage.getItem(OPEN_KEY) === "1") queueMicrotask(() => setOpen(true));
    } catch {
      // Storage refused: it starts closed.
    }
  }, []);
  useEffect(() => {
    try {
      if (open) sessionStorage.setItem(OPEN_KEY, "1");
      else sessionStorage.removeItem(OPEN_KEY);
    } catch {
      // As above.
    }
  }, [open]);
  // The page makes room only while he is on show.
  useEffect(() => {
    document.documentElement.classList.toggle(OPEN_CLASS, shown);
    return () => document.documentElement.classList.remove(OPEN_CLASS);
  }, [shown]);
  useEffect(() => {
    if (!shown) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [shown]);
  const width = useSolWidth();
  const fit = useFitToKeyboard(shown);
  return (
    <>
      {open && tucked && (
        <button
          type="button"
          onClick={() => setTucked(false)}
          aria-label="Bring Sol back"
          title="Bring Sol back"
          className="sol-tab fixed bottom-28 right-0 z-40 flex items-center gap-1.5 rounded-l-2xl bg-[#3a3d43] py-2 pl-2 pr-1.5 shadow-[0_6px_24px_rgba(20,22,26,0.22)] transition-[padding] hover:pr-3 print:hidden"
        >
          <SolMark className="size-7" />
        </button>
      )}
      <aside
        aria-label="Sol"
        aria-hidden={!shown}
        style={fit}
        className={clsx(
          "sol-panel fixed inset-y-0 right-0 z-50 w-full border-l border-line bg-surface transition-transform duration-300 motion-reduce:transition-none print:hidden lg:z-40 lg:w-[var(--sol-w)]",
          shown
            ? "translate-x-0 shadow-2xl min-[1440px]:shadow-[-8px_0_30px_rgba(20,22,26,0.06)]"
            : "pointer-events-none invisible translate-x-full",
        )}
      >
        {shown && (
          // The left edge drags the panel wider or narrower (desktop only); a double press puts it back.
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag to change Sol's width"
            aria-valuenow={width.px}
            aria-valuemin={SOL_PANEL.min}
            aria-valuemax={SOL_PANEL.max}
            tabIndex={0}
            title="Drag to change the width. Double-click to reset."
            onPointerDown={width.startDrag}
            onDoubleClick={width.reset}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") width.set(width.px + 32);
              else if (e.key === "ArrowRight") width.set(width.px - 32);
            }}
            className="group absolute inset-y-0 -left-1.5 z-10 hidden w-3 cursor-col-resize touch-none lg:block"
          >
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition-colors group-hover:bg-sun-line group-focus-visible:bg-sun-line" />
            <span className="absolute left-1/2 top-1/2 h-10 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-line transition-colors group-hover:bg-sun-line" />
          </div>
        )}
        {open && (
          <SolChat
            side
            question={question}
            draft={draft}
            onClose={() => {
              setTucked(false);
              setOpen(false);
            }}
            onMinimise={() => setTucked(true)}
          />
        )}
      </aside>
    </>
  );
}

const WIDTH_KEY = "renuabl.design.sol-width";

/**
 * The panel's width (sol-panel.ts), kept on the device and set as `--sol-w`, which the page, the rail and team chat's
 * window already make room by. Only on a wide screen: on a phone the panel covers the page.
 */
function useSolWidth() {
  const [px, setPx] = useState<number>(SOL_PANEL.standard);
  const apply = (asked: number, keep: boolean) => {
    const next = solPanelWidth(asked, window.innerWidth);
    setPx(next);
    document.documentElement.style.setProperty("--sol-w", `${next}px`);
    if (keep) {
      try {
        localStorage.setItem(WIDTH_KEY, String(next));
      } catch {
        // Storage refused: it lasts for this page only.
      }
    }
  };
  useEffect(() => {
    let kept = NaN;
    try {
      kept = Number(localStorage.getItem(WIDTH_KEY) ?? NaN);
    } catch {
      // As above.
    }
    const fit = () => apply(Number.isFinite(kept) ? kept : SOL_PANEL.standard, false);
    fit();
    // A narrower window keeps room for the page.
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      document.documentElement.style.removeProperty("--sol-w");
    };
  }, []);
  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    // Held by the handle, so a frame under the pointer (the design drawer) can't take the drag.
    e.currentTarget.setPointerCapture(e.pointerId);
    const root = document.documentElement;
    root.classList.add("sol-resizing");
    const move = (m: PointerEvent) => apply(window.innerWidth - m.clientX, false);
    const up = (m: PointerEvent) => {
      apply(window.innerWidth - m.clientX, true);
      root.classList.remove("sol-resizing");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return {
    px,
    startDrag,
    set: (n: number) => apply(n, true),
    reset: () => {
      try {
        localStorage.removeItem(WIDTH_KEY);
      } catch {
        // As above.
      }
      apply(SOL_PANEL.standard, false);
    },
  };
}

/** How many of Sol's lines are unread, asked every minute and kept in step with any Sol on screen. */
export function useSolUnread(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const read = () =>
      void loadSol().then((r) => {
        if (live && r.ok) setN(r.state.unread);
      });
    read();
    const t = window.setInterval(() => document.visibilityState === "visible" && read(), EVERY_MS);
    const changed = (e: Event) => setN((e as CustomEvent<SolState>).detail?.unread ?? 0);
    window.addEventListener(SOL_CHANGED, changed);
    return () => {
      live = false;
      window.clearInterval(t);
      window.removeEventListener(SOL_CHANGED, changed);
    };
  }, []);
  return n;
}

/** Whether a deal's Sol sheet is folded into the phone's foot bar round (`data-deal-sol-tucked`, `DEAL_SOL_STATE`). */
function useDealSolTucked(): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const read = () => setHeld(document.documentElement.dataset.dealSolTucked === "1" && document.documentElement.dataset.dealSol === "1");
    read();
    window.addEventListener(DEAL_SOL_STATE, read);
    return () => window.removeEventListener(DEAL_SOL_STATE, read);
  }, []);
  return held;
}

/** Whether Sol's panel is open, as it says (`SOL_STATE`). */
export function useSolOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const said = (e: Event) => setOpen(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(SOL_STATE, said);
    return () => window.removeEventListener(SOL_STATE, said);
  }, []);
  return open;
}

/**
 * Sol's round in the nav (1 Nov 2026, Martin: Sol deserves his place beside the design tool). The design tool is the
 * orange round at one end of the sections; Sol is the graphite round at the other, his mark lit inside, so the two
 * tools frame the sections without the one signal colour being spent twice. Pressing it opens his panel over the page
 * you are on (his own page is a press further, from the panel); his sun beats like a heart, and while a reply waits his
 * count glows.
 * `phone` is the foot bar's raised round. Since 20 Nov 2026 (Martin: "I want Sol to move into the Floating bar and
 * replace the chat icon") his round heads the floating bar on the right (`rail`: standing out of its top, as team
 * chat's did), and on the design tool, where that bar is put away, a small one sits in the top card (`small`).
 */
export function SolNavButton({ phone = false, rail = false, small = false }: { phone?: boolean; rail?: boolean; small?: boolean }) {
  const unread = useSolUnread();
  const open = useSolOpen();
  const waiting = unread > 0 && !open;
  const router = useRouter();
  const path = usePathname();
  // On the phone's foot bar he takes you to Today's first view, Business or My month (22 Nov 2026, Martin: "tapping
  // the centre sol icon in the dock should actually avail the today business page"); his chat opens from the small
  // boxes on a deal and the feed as soon as something is typed in them.
  const dealSol = useDealSolTucked();
  const goToday = () => {
    // On a deal, Sol folded away sits in this round (22 Nov 2026, Martin: "he should minimise visually onto the centre
    // sol icon so the user can see that's where they can re-engage Sol on the deal"): a press brings him back out.
    if (dealSol) return window.dispatchEvent(new Event(DEAL_SOL_TOGGLE));
    if (open) toggleSolHere(false);
    if (path === "/design") window.dispatchEvent(new Event(TODAY_FIRST));
    else router.push("/design?today=first");
  };
  // On the phone, a press brings Chat and Feed out of him (23 Nov 2026, Martin): Chat is Today, Feed the deal feed.
  const [fan, setFan] = useState<HTMLElement | null>(null);
  const [fanPath, setFanPath] = useState(path);
  if (fanPath !== path) {
    setFanPath(path);
    setFan(null);
  }
  const press = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!phone) return toggleSolHere(false);
    if (dealSol) return window.dispatchEvent(new Event(DEAL_SOL_TOGGLE));
    const at = e.currentTarget;
    setFan((f) => (f ? null : at));
  };
  return (
    <>
      {phone && fan && <SolFan anchor={fan} onChat={goToday} feedHref="/design/sales/feed" onClose={() => setFan(null)} />}
      <button
        type="button"
        aria-expanded={phone && !dealSol ? Boolean(fan) : undefined}
        onClick={press}
        title={phone ? (dealSol ? "Sol on this deal" : "Chat or Feed") : "Sol, your assistant"}
        data-holding={phone && dealSol ? "" : undefined}
        aria-label={
          phone
            ? dealSol
              ? "Sol on this deal"
              : unread
                ? `Sol: ${unread} unread. Chat or Feed`
                : "Sol: Chat or Feed"
            : unread
              ? `Sol: ${unread} unread`
              : "Sol, your assistant"
        }
        aria-pressed={open}
        className={clsx(
          "sol-orb group relative flex shrink-0 items-center justify-center rounded-full transition-shadow",
          // On the bar he is a bulb: wider than the bar and standing out of its top, as team chat's round used to
          // (20 Nov 2026, Martin: "lets make the Sol brain larger so sits like a bulb (like the chat used to)").
          small ? "size-10" : rail ? "mt-1 mb-0.5 size-12" : phone ? "size-[53px]" : "-my-2 size-12",
        )}
      >
        {/* No rays (3 Nov 2026, Martin): the sun itself beats like a heart, a subtle signal to engage. No ring when his
          panel is open and no stars (18 Nov 2026, Martin: "lose its halo ring and resemble the same as the sol icon in
          the right hand chat"). */}
        {/* On the floating bar he is written intelligence beside the voice agents' sound wave (3 Dec 2026, Martin: "Go
            with D, the spark"): a graphite round as theirs, the spark over two lines in his orange, no sun. */}
        {rail ? (
          <span className="grid size-12 place-items-center rounded-full bg-primary text-sun-line shadow-[0_2px_8px_rgba(0,0,0,0.35)] ring-2 ring-transparent transition group-hover:-translate-y-0.5 group-hover:ring-sun-line group-focus-visible:ring-sun-line motion-reduce:transform-none">
            <SolSpark className="size-6" />
          </span>
        ) : (
          <span className={clsx("sol-heartbeat inline-flex", phone && "sol-sun-face")}>
            <SolMark
              className={clsx(
                "transition-transform duration-300 group-hover:scale-110",
                small ? "size-8" : rail ? "size-10" : phone ? "size-11" : "size-[38px]",
              )}
            />
          </span>
        )}
        {/* On the post-sale dock he is his etched brain glowing lime in a graphite round, the tiles' family (23 Nov 2026,
          Martin: "imagine sol with all the orange taken away. The etch lines remain", then D of four); the sun fades
          out and the round in as the dock turns. */}
        {phone && (
          // Shown by display, not opacity (23 Nov 2026, Martin: missing on his iPhone): Safari left the round unpainted
          // when its opacity changed under the dock's frosted glass. The glow is a wide faint stroke inside the drawing,
          // not a CSS filter, for the same reason.
          <span className="sol-etch-face pointer-events-none absolute inset-0 items-center justify-center rounded-full">
            <svg viewBox="9 10 82 82" className="size-10" aria-hidden>
              <g opacity={0.3}>
                <SunBrainLines stroke="currentColor" width={6} />
              </g>
              <SunBrainLines stroke="currentColor" width={2.4} />
            </svg>
          </span>
        )}
        {waiting && (
          <span className="sol-glow absolute -bottom-1 -right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-sun-line px-1 text-[10px] font-semibold text-white ring-2 ring-surface">
            {unread}
          </span>
        )}
      </button>
    </>
  );
}

/**
 * The rail down the right-hand edge (31 Oct 2026, as Primero's): team chat as a larger round standing out of it
 * (3 Nov 2026, Martin: the focus point), then notifications and email (moved from the top bar), then the sales at a
 * glance. Sol left it for his round in the nav (1 Nov 2026). Wide screens only.
 */
export function SolRail({
  team,
  assistant,
  routines,
}: {
  team?: React.ReactNode;
  assistant?: React.ReactNode;
  routines?: React.ReactNode;
}) {
  // The floating bar, half way down the right, as it was (14 Nov 2026, Martin: the loose rounds in the corner were
  // tried the same day and he didn't like them: "I want the old look and positioning of the floating bar… with just
  // the chat and the 2 agents"). It holds only who you talk to: team chat and the business's agents. The tools that
  // used to sit under them stay where they went: the calculator and email in the top card, the proposals in the CRM.
  // Sol heads it, in team chat's old place, and team chat sits under the bar on its own (20 Nov 2026, Martin: "I want
  // Sol to move into the Floating bar and replace the chat icon. im thinking the chat icon will sit below the floating
  // bar on its own").
  // Slim and graphite, with team chat in its foot (20 Nov 2026, Martin, from the mock-ups: "my pick is actually A - but
  // instead of the bar being white it should be black/graphite like B"; the chat under the bar "feels like something
  // that was put there for lack of a better idea"). No names under the rounds: each says who it is on hover.
  return (
    <aside
      aria-label="Who you talk to: Sol, your agents and your team"
      className="sol-rail fixed right-4 top-1/2 z-30 hidden w-[3.25rem] -translate-y-1/2 flex-col items-center gap-3 print:hidden lg:flex"
    >
      <div className="glass-rail relative flex w-full flex-col items-center gap-2.5 rounded-full px-1.5 py-1.5">
        <SolNavButton rail />
        {assistant && <span className="h-px w-6 bg-white/15" aria-hidden />}
        {/* The business's agents (rail-agents.tsx). */}
        {assistant}
        {team && (
          <>
            <span className="h-px w-6 bg-white/15" aria-hidden />
            <span className="team-in-rail">{team}</span>
          </>
        )}
      </div>
      {/* Routines float under the bar, held to it by a bridge (routines-round.tsx). */}
      {routines}
    </aside>
  );
}

/**
 * On a phone the panel follows the part of the screen the keyboard leaves (23 Nov 2026, Martin: with the keyboard up
 * in Safari the panel stopped short and the page showed under it). Safari keeps a fixed panel on the whole page while
 * the keyboard is up and scrolls the page under it, so the panel is set to the visible part (`visualViewport`) and the
 * page behind it is held still. A wide screen keeps the panel as it is (globals.css reads these only under 1024px).
 */
function useFitToKeyboard(shown: boolean): React.CSSProperties | undefined {
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!shown || !vv || window.matchMedia("(min-width: 1024px)").matches) {
      queueMicrotask(() => setBox(null));
      return;
    }
    const root = document.documentElement;
    root.classList.add("sol-phone-open");
    const fit = () => setBox({ top: Math.max(0, vv.offsetTop), height: vv.height });
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      root.classList.remove("sol-phone-open");
    };
  }, [shown]);
  if (!box) return undefined;
  return { ["--vv-top" as string]: `${box.top}px`, ["--vv-h" as string]: `${box.height}px` };
}
