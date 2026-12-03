"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FileText, PenTool, ReceiptText, X } from "lucide-react";
import clsx from "clsx";

/**
 * The design tool slides over the page as a drawer, never a new screen (5 Nov 2026, Martin: the intention is not to
 * stay in the designer for long, especially once it designs itself). Every link to the designer anywhere in the frame
 * opens it here; inside the drawer the designer is the real page in a frame, shown bare (`embed=1`).
 */
const DESIGNER = "/design/roof";

/**
 * The window's width (21 Nov 2026, Martin: "the ability to expand horizontally the size of the designer"). Unset, it is
 * 1.62 times its height (the picture's own shape); dragged from either side edge it takes the width chosen, up to the
 * screen less a gutter, kept on the device. A double click on an edge goes back to the usual.
 */
const POP_WIDTH_KEY = "renuabl.design.popup-width";
const POP_MIN = 720;
const POP_USUAL = "calc(min(92dvh, 62rem) * 1.62)";
const popWidth = (px: number | null) => `min(calc(100vw - 3rem), ${px ? `${px}px` : POP_USUAL})`;
// On a wide screen the tools' rounds sit in the grey left of the window, so room is kept for them.
const popMax = () => window.innerWidth - (window.innerWidth >= 1280 ? 176 : 48);
const OPEN_EVENT = "renuabl:open-design";

/** True inside the drawer's frame. */
export const inDrawer = () => typeof window !== "undefined" && window.parent !== window;

/** The designer's address with the frame's mark on it. */
function embedded(href: string): string {
  const u = new URL(href, window.location.origin);
  u.searchParams.set("embed", "1");
  return u.pathname + u.search;
}

const isDesigner = (href: string) => {
  try {
    const u = new URL(href, window.location.origin);
    return u.origin === window.location.origin && u.pathname === DESIGNER;
  } catch {
    return false;
  }
};

/** A deal's proposal screen: the second tool the pop-up holds (8 Nov 2026, Martin: the proposal is a tool like the designer). */
const PROPOSAL = /^\/design\/deals\/([^/]+)\/proposal$/;
const isProposal = (href: string) => {
  try {
    const u = new URL(href, window.location.origin);
    return u.origin === window.location.origin && PROPOSAL.test(u.pathname);
  } catch {
    return false;
  }
};
/** Either tool the pop-up opens. */
export const isPopupTool = (href: string) => isDesigner(href) || isProposal(href);

/** Which tool an address is, and the deal it is for when it names one. */
export function toolOf(href: string): { kind: "design" | "proposal"; job: string | null } {
  const u = new URL(href, "http://x");
  const m = PROPOSAL.exec(u.pathname);
  return m ? { kind: "proposal", job: decodeURIComponent(m[1]) } : { kind: "design", job: u.searchParams.get("job") };
}
/** The two tools' addresses for a deal. */
export const designHref = (job: string) => `${DESIGNER}?job=${encodeURIComponent(job)}`;
export const proposalHref = (job: string) => `/design/deals/${encodeURIComponent(job)}/proposal`;

/**
 * Opens a designer address: inside the drawer it stays there (the shell is bare in a frame); elsewhere the drawer slides
 * over the page (or, with no drawer to hear it, the page goes there as before).
 */
export function openDesigner(href: string, router: { push: (href: string) => void }, otherwise?: () => void) {
  if (inDrawer()) return otherwise ? otherwise() : router.push(href);
  const ask = new CustomEvent<{ href: string; heard: boolean }>(OPEN_EVENT, { detail: { href, heard: false } });
  window.dispatchEvent(ask);
  if (!ask.detail.heard) {
    if (otherwise) otherwise();
    else router.push(href);
  }
}

/** The drawer is told by the designer inside it (same site only). */
/** `proposal` may carry the deal's id, for a designer that found its deal by the roof (no `job=` in its address). */
type News = {
  saved?: boolean;
  unsaved?: boolean;
  fold?: boolean;
  go?: string;
  proposal?: boolean | string;
  job?: string;
  presenting?: boolean;
};
function tell(news: News) {
  if (inDrawer()) window.parent.postMessage({ renuablDesign: news }, window.location.origin);
}

/** A plain left click on a link, the kind the drawer takes over (not a new tab, not a download). */
function plainLink(e: MouseEvent): HTMLAnchorElement | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return null;
  return a;
}

/**
 * The designer over the page: a centred window with the page's grey either side (8 Nov 2026, Martin: in the same space, so
 * it reads as quick; it was a drawer from the right), the whole screen on a phone. Kept loaded once opened, so closing
 * never loses the work, with a way back at the foot of the page while it holds work not saved.
 */
export function DesignDrawer(props: {
  src: string;
  open: boolean;
  onOpen: () => void;
  onFold: () => void;
  onSaved?: () => void;
  /** Somewhere else in the product was asked for from inside the designer. */
  onGo?: (href: string) => void;
  /** The tab's words while the drawer is out ("Back to the deal"). */
  back?: string;
  /** For a deal: the other tool asked for (Design or Proposal), from the rounds beside the window. */
  onSwitch?: (href: string) => void;
}) {
  const { src, open, onOpen, onFold, onSaved, onGo, back = "Back", onSwitch } = props;
  const tool = toolOf(src);
  // A deal made from inside the designer (16 Nov 2026, Martin: Create deal under the map) is told here, so the deal's
  // tools beside the window (Record, the proposal) are there at once, without loading the designer again.
  const [adopted, setAdopted] = useState<{ src: string; job: string } | null>(null);
  const dealJob = tool.job ?? (adopted?.src === src ? adopted.job : null);
  const [loaded, setLoaded] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const frameEl = useRef<HTMLIFrameElement>(null);
  const srcNow = useRef(src);
  useEffect(() => {
    srcNow.current = src;
  });
  // The designer's "Proceed to proposal" (15 Nov 2026, Martin): it saves, then asks for the deal's proposal in this window.
  // The deal is the one the designer names when this window wasn't told it (3 Dec 2026, Martin: "won't proceed to
  // proposal. won't tell me why": a roof opened from its address found its deal itself, and this window, knowing none,
  // did nothing). With nowhere to switch to, the proposal opens as its own page.
  const onProposal = (named?: string) => {
    const job = named ?? dealJob;
    if (!job) return;
    if (onSwitch) onSwitch(proposalHref(job));
    else window.location.assign(proposalHref(job));
  };
  const heard = useRef({ onSaved, onFold, onGo, onProposal });
  useEffect(() => {
    heard.current = { onSaved, onFold, onGo, onProposal };
  });
  // Closed (or gone) while a recording had the page curtained: the page comes back, never left blank.
  useEffect(() => {
    if (!open) delete document.documentElement.dataset.curtain;
    return () => {
      delete document.documentElement.dataset.curtain;
    };
  }, [open]);
  useEffect(() => {
    // Opening it is what loads it; from then on it stays.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setLoaded(true);
  }, [open]);
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const news = (e.data as { renuablDesign?: News } | null)?.renuablDesign;
      if (!news) return;
      if (news.fold) heard.current.onFold();
      if (news.proposal) {
        const named = typeof news.proposal === "string" && /^[\w-]{1,80}$/.test(news.proposal) ? news.proposal : undefined;
        heard.current.onProposal(named);
      }
      if (typeof news.go === "string" && news.go.startsWith("/")) {
        heard.current.onFold();
        heard.current.onGo?.(news.go);
      }
      if (typeof news.job === "string" && /^[\w-]{1,80}$/.test(news.job)) setAdopted({ src: srcNow.current, job: news.job });
      if (typeof news.unsaved === "boolean") setUnsaved(news.unsaved);
      if (news.saved) {
        setUnsaved(false);
        heard.current.onSaved?.();
      }
      // A walkthrough recording: only the designer's window shows on this page until it stops (walkthrough.ts).
      if (typeof news.presenting === "boolean") {
        if (news.presenting) document.documentElement.dataset.curtain = "";
        else delete document.documentElement.dataset.curtain;
      }
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  const [popW, setPopW] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    try {
      const kept = Number(window.localStorage.getItem(POP_WIDTH_KEY));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (kept >= POP_MIN) setPopW(kept);
    } catch {
      /* no storage: the usual width */
    }
  }, []);
  const keepWidth = (px: number | null) => {
    setPopW(px);
    try {
      if (px) window.localStorage.setItem(POP_WIDTH_KEY, String(Math.round(px)));
      else window.localStorage.removeItem(POP_WIDTH_KEY);
    } catch {
      /* not kept */
    }
  };
  // Dragging a side edge: the window stays centred, so its width is twice the pointer's distance from the middle.
  const dragEdge = (e: React.PointerEvent) => {
    e.preventDefault();
    setDragging(true);
    let last: number | null = popW;
    const move = (m: PointerEvent) => {
      last = Math.max(POP_MIN, Math.min(popMax(), Math.abs(m.clientX - window.innerWidth / 2) * 2));
      setPopW(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragging(false);
      keepWidth(last);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  useEffect(() => {
    if (!open) return;
    // The page under it doesn't scroll while the design is out; Escape folds it away.
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && onFold();
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", key);
    };
  }, [open, onFold]);
  useEffect(() => {
    if (!unsaved) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [unsaved]);

  if (!loaded) return null;
  const frame = embedded(src);
  // The quote, in one press from beside the window (8 Nov 2026, Martin: a proposal that can't be sent for a quote line
  // should be one click from the quote): the designer open is told to bring its quote out; else the designer opens on it.
  const openQuote = () => {
    if (tool.kind === "design") frameEl.current?.contentWindow?.postMessage({ renuablDesign: { side: "quote" } }, window.location.origin);
    else if (onSwitch && dealJob) onSwitch(`${designHref(dealJob)}&side=quote`);
  };
  // To the proposal from a design not saved yet (8 Nov 2026, Martin: a "lose your changes?" box appeared): the proposal
  // reads the saved design, so the designer is asked to save first, and the proposal opens once it has. If no word comes
  // back in a few seconds (the save failed), it goes on as before and the page asks.
  const saveThen = (href: string) => {
    if (!onSwitch) return;
    const win = frameEl.current?.contentWindow;
    if (tool.kind !== "design" || !unsaved || !win) return onSwitch(href);
    let timer = 0;
    const finish = () => {
      window.removeEventListener("message", hear);
      window.clearTimeout(timer);
      onSwitch(href);
    };
    const hear = (e: MessageEvent) => {
      if (e.origin === window.location.origin && (e.data as { renuablDesign?: News } | null)?.renuablDesign?.saved) finish();
    };
    window.addEventListener("message", hear);
    timer = window.setTimeout(finish, 6000);
    win.postMessage({ renuablDesign: { save: true } }, window.location.origin);
  };
  return (
    <>
      <div
        className={clsx(
          "fixed inset-0 z-[59] bg-ink/30 backdrop-blur-[2px] transition-opacity duration-200",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onFold}
        aria-hidden
      />
      {/* A centred window, about as wide as it is tall, with the page's grey either side (8 Nov 2026, Martin: in the same
          space, so it reads as quick); the whole screen on a phone. It opens with a short zoom from a touch smaller. */}
      <section
        role="dialog"
        data-design-popup
        aria-modal={open}
        aria-label={tool.kind === "proposal" ? "Proposal" : "Design"}
        aria-hidden={!open}
        style={{ "--pop-w": popWidth(popW) } as React.CSSProperties}
        className={clsx(
          "fixed inset-0 z-[60] m-auto flex flex-col overflow-hidden bg-canvas ease-out motion-reduce:transition-none",
          dragging ? "transition-none" : "transition duration-200",
          "sm:h-[min(92dvh,62rem)] sm:w-[var(--pop-w)] sm:rounded-[28px] sm:shadow-[0_30px_80px_rgba(11,11,12,0.28)] sm:ring-1 sm:ring-line",
          open ? "scale-100 opacity-100" : "pointer-events-none scale-[0.97] opacity-0",
        )}
      >
        {/* No bar of its own (8 Nov 2026, Martin: the map taller and wider): the close round sits in the corner, beside the
            designer's own slim row, which keeps it clear. */}
        <div className="absolute right-6 top-4 z-10 flex items-center gap-1">
          <button
            type="button"
            onClick={onFold}
            className="flex size-9 items-center justify-center rounded-full bg-surface text-ink-2 shadow-sm ring-1 ring-line hover:text-ink"
            aria-label={back}
            title={unsaved ? `${back} (not saved yet)` : back}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {/* A new address in the frame is a new designer: keyed so it loads afresh. */}
        <iframe
          ref={frameEl}
          key={frame}
          src={frame}
          title={tool.kind === "proposal" ? "Proposal" : "Design tool"}
          className={clsx("min-h-0 w-full flex-1 border-0", dragging && "pointer-events-none")}
        />
        {/* The side edges: drag to widen or narrow, double click for the usual width. */}
        {(["left-0", "right-0"] as const).map((side) => (
          <div
            key={side}
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag to change the window's width"
            title="Drag to change the width · double click for the usual"
            onPointerDown={dragEdge}
            onDoubleClick={() => keepWidth(null)}
            className={clsx("group absolute inset-y-0 z-20 hidden w-3 cursor-ew-resize items-center justify-center sm:flex", side)}
          >
            <span
              className={clsx("h-16 w-1 rounded-full bg-ink/15 opacity-0 transition group-hover:opacity-100", dragging && "opacity-100")}
            />
          </div>
        ))}
      </section>
      {/* Its tools as rounds in the grey just left of the window (wide screens): the designer's orange round, the quote and
          the proposal's, the one open ringed. A site with no deal has them too (9 Nov 2026, Martin): its Proposal says why
          there is none yet and how to put it on a deal. */}
      {open && onSwitch && (dealJob || tool.kind === "design") && (
        <nav
          data-design-popup
          aria-label="This deal's tools"
          className="popup-tools fixed top-1/2 z-[61] hidden -translate-y-1/2 flex-col gap-3 xl:flex"
          style={{ "--pop-w": popWidth(popW) } as React.CSSProperties}
        >
          <button
            type="button"
            onClick={() =>
              // Already designing: the round brings the Designer view (the home, Sol, the switchboard, the notes) out or away.
              tool.kind === "design"
                ? frameEl.current?.contentWindow?.postMessage({ renuablDesign: { side: "designer" } }, window.location.origin)
                : onSwitch(designHref(dealJob!))
            }
            aria-pressed={tool.kind === "design"}
            aria-label="Design"
            title="Design"
            className={clsx(
              "flex size-12 items-center justify-center rounded-full bg-sun-line text-white shadow-[0_6px_18px_rgba(255,90,31,0.35)] transition hover:brightness-105",
              tool.kind === "design" && "ring-4 ring-white/70",
            )}
          >
            <PenTool className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={openQuote}
            aria-label="Quote"
            title="Quote: the lines, their costs and what is still to decide"
            className="flex size-12 items-center justify-center rounded-full bg-surface text-ink shadow-[0_6px_18px_rgba(11,11,12,0.18)] ring-1 ring-line transition hover:text-sun-line"
          >
            <ReceiptText className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() =>
              tool.kind === "proposal"
                ? undefined
                : dealJob
                  ? saveThen(proposalHref(dealJob))
                  : frameEl.current?.contentWindow?.postMessage({ renuablDesign: { side: "proposal" } }, window.location.origin)
            }
            aria-pressed={tool.kind === "proposal"}
            aria-label="Proposal"
            title="Proposal"
            className={clsx(
              "flex size-12 items-center justify-center rounded-full bg-surface text-sun-line shadow-[0_6px_18px_rgba(11,11,12,0.18)] ring-1 ring-line transition hover:text-ink",
              tool.kind === "proposal" && "ring-4 ring-white/70",
            )}
          >
            <FileText className="size-5" aria-hidden />
          </button>
        </nav>
      )}
      {/* Closed with work not saved: a way back to it, at the foot of the page. */}
      {!open && unsaved && (
        <button
          type="button"
          onClick={onOpen}
          className="fixed bottom-5 left-1/2 z-[58] inline-flex h-10 -translate-x-1/2 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-ink shadow-lift"
        >
          <PenTool className="size-4 text-sun-line" aria-hidden /> Back to the design
          <span className="text-xs text-white/70">· not saved yet</span>
        </button>
      )}
    </>
  );
}

/**
 * The frame's drawer (in `DesignShell`): any link to the designer, and `openDesigner`, slide it over the page. On the
 * design tool's own page its home link goes on as a page, so the home stays where it is.
 */
export function ShellDesignDrawer() {
  const router = useRouter();
  const path = usePathname();
  const [src, setSrc] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const unsaved = useRef(false);
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const hearUnsaved = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const news = (e.data as { renuablDesign?: News } | null)?.renuablDesign;
      if (news && typeof news.unsaved === "boolean") unsaved.current = news.unsaved;
      if (news?.saved) unsaved.current = false;
    };
    const show = (href: string) => {
      const u = new URL(href, window.location.origin);
      u.searchParams.delete("embed");
      const next = u.pathname + u.search;
      const was = shown.current;
      if (was && was !== next) {
        if (unsaved.current && !window.confirm("The design open has changes that aren't saved. Open this and lose them?"))
          return setOpen(true);
        unsaved.current = false;
      }
      shown.current = next;
      setSrc(next);
      setOpen(true);
    };
    const asked = (e: Event) => {
      const detail = (e as CustomEvent<{ href: string; heard: boolean }>).detail;
      detail.heard = true;
      show(detail.href);
    };
    const click = (e: MouseEvent) => {
      const a = plainLink(e);
      if (!a || !isPopupTool(a.href)) return;
      // The design home's own page keeps its home link as a page.
      const u = new URL(a.href);
      if (window.location.pathname === DESIGNER && !u.search) return;
      e.preventDefault();
      show(a.href);
    };
    window.addEventListener("message", hearUnsaved);
    window.addEventListener(OPEN_EVENT, asked);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("message", hearUnsaved);
      window.removeEventListener(OPEN_EVENT, asked);
      document.removeEventListener("click", click, true);
    };
  }, []);
  // A new page folds the drawer away.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [path]);
  if (!src) return null;
  const job = toolOf(src).job;
  return (
    <DesignDrawer
      src={src}
      open={open}
      onOpen={() => setOpen(true)}
      onFold={() => setOpen(false)}
      // The customer's name and other links in the designer: that page, under the drawer.
      onGo={(href) => router.push(href)}
      // What the page underneath shows of the design (a deal's system, the design home's lists) is read again.
      onSaved={() => router.refresh()}
      back={job ? "Back" : "Close"}
      onSwitch={(href) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { href, heard: false } }))}
    />
  );
}

/**
 * Inside the drawer's frame (the bare shell): links to the designer stay in the frame; links anywhere else in the
 * product fold the drawer and go there on the page underneath (a Link whose click is already taken goes nowhere).
 */
export function DrawerFrameLinks() {
  useEffect(() => {
    if (!inDrawer()) return;
    const click = (e: MouseEvent) => {
      const a = plainLink(e);
      if (!a) return;
      const u = new URL(a.href);
      if (u.origin !== window.location.origin || isPopupTool(u.href)) return;
      e.preventDefault();
      tell({ go: u.pathname + u.search + u.hash });
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  return null;
}

/** Whether this page is inside the drawer's frame, without upsetting the server's render. */
export function useInDrawer(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => window.parent !== window,
    () => false,
  );
}

/** From inside the drawer: show this page underneath, the drawer folded. */
export const goUnderneath = (href: string) => tell({ go: href });
