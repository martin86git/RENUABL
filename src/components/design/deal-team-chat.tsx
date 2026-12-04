"use client";

import { TEXT_MAX } from "@/lib/domain/design/contact-reach";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import clsx from "clsx";
import { linkRuns } from "@/lib/domain/design/sol-meeting";
import { MeetingCard } from "./meeting-card";
import { Bell, CalendarCheck, Check, ChevronDown, MessageSquare, PencilRuler, RotateCcw, SendHorizonal, Tag, Users } from "lucide-react";
import {
  ASK_TYPES,
  DEAL_TEAM_POLL_MS,
  askHeadline,
  quoteWords,
  CUSTOMER_WRITER,
  SOL_WRITER,
  briefHref,
  saidWhen,
  typingMention,
  writerName,
  type DealLine,
} from "@/lib/domain/design/deal-team";
import { handleOf, mentionText } from "@/lib/domain/design/mentions";
import { agoWords } from "@/lib/domain/design/deal-feed";
import { DEAL_TEAM_CHANGED, followDealChat, loadDealTeam, markAskDone, sayOnDeal, type DealTeamView } from "@/lib/services/deal-team";
import { openDesigner } from "./design-drawer";
import { SolIcon } from "./sol-icon";

type Person = { email: string; name: string };
const SOL_PERSON: Person = { email: SOL_WRITER, name: "Sol" };
/** How long to look for Sol's answer after he's tagged, and how often. */
const SOL_WAIT_MS = 90_000;
const SOL_LOOK_MS = 3_000;

/**
 * The team chat on a deal (deal-team.ts; 8 Nov 2026, Martin): the business's own people and Sol, never the customer.
 * `pad` is the small version beside a card on Today's deal feed (the latest lines and a box); otherwise the whole
 * conversation, as the deal's Team tab. Sol's requests show what he wants, the customer's words it rests on, one
 * button to act and Mark done.
 */
export function DealTeamChat(props: {
  jobId: string;
  pad?: boolean;
  /** Filling a window (the team chat window): the lines scroll, the box stays at the foot. */
  fill?: boolean;
  initial?: DealLine[];
  onChanged?: () => void;
  /** The pad as a glance (8 Nov 2026, Martin): pressing it or typing in its box opens the larger chat, with what was typed. */
  onOpen?: (typed: string) => void;
  /** Words to start the box with, and the box focused, for the larger chat opened from the pad. */
  startText?: string;
  autoFocus?: boolean;
  /** Lines the pad leaves out because its card already says them (Sol's open request, 10 Nov 2026). */
  hide?: readonly string[];
}) {
  const { jobId, pad, fill } = props;
  const [following, setFollowing] = useState<boolean | null>(null);
  const lastSeen = useRef(-1);
  const end = useRef<HTMLLIElement>(null);
  const [view, setView] = useState<DealTeamView | null>(null);
  const [lines, setLines] = useState<DealLine[]>(props.initial ?? []);
  const [problem, setProblem] = useState<string | null>(null);
  const [waitingOnSol, setWaitingOnSol] = useState<number | null>(null);
  const onChanged = useRef(props.onChanged);
  useEffect(() => {
    onChanged.current = props.onChanged;
  }, [props.onChanged]);

  const load = useCallback(async () => {
    // The whole chat on screen reads it; the pad does not.
    const r = await loadDealTeam(jobId, !pad);
    if (r.ok) {
      setView(r);
      setLines(r.lines);
      setFollowing(r.following);
      setProblem(null);
      // Read here is read everywhere: the team chat window and its count follow.
      if (!pad && r.lines.length !== lastSeen.current) {
        lastSeen.current = r.lines.length;
        window.dispatchEvent(new CustomEvent(DEAL_TEAM_CHANGED, { detail: { jobId } }));
      }
      return r.lines;
    }
    setProblem(r.message);
    return null;
  }, [jobId, pad]);

  // The full chat reads itself and keeps up; the pad reads itself only once it is used (the feed brings its lines).
  useEffect(() => {
    if (pad) return;
    const first = window.setTimeout(() => void load(), 0);
    const t = window.setInterval(() => document.visibilityState === "visible" && void load(), DEAL_TEAM_POLL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(t);
    };
  }, [pad, load]);
  // After @Sol, look for his answer for a while.
  useEffect(() => {
    if (waitingOnSol === null) return;
    const t = window.setInterval(async () => {
      const got = await load();
      const answered = got?.some((l) => l.by === SOL_WRITER && Date.parse(l.at) > waitingOnSol);
      if (answered || Date.now() - waitingOnSol > SOL_WAIT_MS) {
        setWaitingOnSol(null);
        onChanged.current?.();
      }
    }, SOL_LOOK_MS);
    return () => window.clearInterval(t);
  }, [waitingOnSol, load]);

  const changed = () => {
    window.dispatchEvent(new CustomEvent(DEAL_TEAM_CHANGED, { detail: { jobId } }));
    onChanged.current?.();
  };

  // The team chat is for the team (26 Nov 2026, Martin: "The team chat shouldn't give the option of the customer"):
  // texting the customer is done from Customer chat, the Text button and the agent's contacts, never from here.

  const send = async (text: string): Promise<boolean> => {
    const r = await sayOnDeal(jobId, text);
    if (!r.ok) {
      setProblem(r.message);
      return false;
    }
    setProblem(null);
    setLines((all) => [...all, r.line]);
    if (r.solAnswering) setWaitingOnSol(Date.now() - 2_000);
    await load();
    changed();
    return true;
  };

  const settle = async (lineId: string, done: boolean) => {
    const r = await markAskDone(jobId, lineId, done);
    if (!r.ok) setProblem(r.message);
    await load();
    changed();
  };

  // Once it has read the chat itself, the pad still takes the feed's lines when they are newer (written elsewhere since).
  const newest = (l: readonly DealLine[] | undefined) => l?.at(-1)?.at ?? "";
  const current = view && (!pad || newest(lines) >= newest(props.initial)) ? lines : (props.initial ?? lines);
  const shown = pad ? current.filter((l) => !props.hide?.includes(l.id)).slice(-4) : current;
  const people: Person[] = view?.members ?? [];
  useEffect(() => {
    if (fill) end.current?.scrollIntoView({ block: "end" });
  }, [fill, shown.length]);
  const toggleFollow = async () => {
    const next = !following;
    setFollowing(next);
    const r = await followDealChat(jobId, next);
    if (!r.ok) {
      setFollowing(!next);
      setProblem(r.message);
    } else changed();
  };

  return (
    <div className={clsx("flex min-w-0 flex-col", pad ? "gap-2" : "gap-3", fill && "h-full min-h-0")}>
      {!pad && (
        <div className="flex items-start gap-3">
          <p className="flex-1 self-center text-[12px] text-muted">Only your team and Sol see this.</p>
          {following !== null && (
            <button
              type="button"
              aria-pressed={following}
              title={following ? "It shows in your team chat and counts there. Press to stop." : "Show it in your team chat"}
              onClick={() => void toggleFollow()}
              className={clsx(
                "inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium ring-1 transition",
                following ? "bg-primary text-primary-ink ring-primary" : "bg-surface text-ink-2 ring-line hover:text-ink",
              )}
            >
              {following ? <Check className="size-3.5" /> : <Bell className="size-3.5" />}
              {following ? "Following" : "Follow"}
            </button>
          )}
        </div>
      )}
      <ul className={clsx("flex flex-col", pad ? "gap-1.5" : "gap-3", fill && "staff-scroll min-h-0 flex-1 overflow-y-auto pr-1")}>
        {shown.length === 0 && (
          <li className={clsx("text-muted", pad ? "text-[12px]" : "rounded-xl bg-surface-2 px-4 py-6 text-center text-[13.5px]")}>
            {pad ? "Nothing said here yet." : "Nothing said about this deal yet. Leave the team a note, or ask Sol."}
          </li>
        )}
        {pad && props.onOpen && shown.length > 0 && (
          <li className="sr-only">
            <button type="button" onClick={() => props.onOpen?.("")}>
              Open the chat on this deal
            </button>
          </li>
        )}
        {shown.map((l) =>
          l.kind === "ask" && l.ask ? (
            <AskCard key={l.id} line={l} jobId={jobId} pad={pad} onSettle={settle} />
          ) : (
            <Line key={l.id} line={l} pad={pad} customer={view?.customer} />
          ),
        )}
        {waitingOnSol !== null && (
          <li className="flex items-center gap-1.5 text-[12px] text-muted" role="status">
            <SolIcon className="size-3.5 text-sun-line" /> Sol is answering…
          </li>
        )}
        {fill && <li ref={end} aria-hidden />}
      </ul>
      {problem && (
        <p className="text-[12.5px] text-danger" role="alert">
          {problem}
        </p>
      )}
      {pad && props.onOpen ? (
        <OpenBox onOpen={props.onOpen} />
      ) : (
        <>
          <Composer
            pad={pad}
            people={people}
            onNeedPeople={() => !view && void load()}
            onSend={send}
            startText={props.startText}
            autoFocus={props.autoFocus}
          />
        </>
      )}
    </div>
  );
}

function Line({ line: l, pad, customer, onReply }: { line: DealLine; pad?: boolean; customer?: string; onReply?: () => void }) {
  const sol = l.by === SOL_WRITER;
  // The customer's own words, come in by text: theirs, on a soft wash of the signal orange with dark words (15 Nov
  // 2026, Martin: "make customer texts appear in orange", then "way too rich. tone it back"), filled so no edge can be
  // cut off by the list's scroll.
  const theirs = l.by === CUSTOMER_WRITER;
  // A text one of the team sent the customer: on the right in graphite, as a phone shows the sender's own.
  const sent = l.kind === "text" && !theirs;
  return (
    <li className={clsx("flex min-w-0", sent && "justify-end", pad ? "text-[12.5px] leading-snug" : "text-[13.5px] leading-relaxed")}>
      {/* A bubble is as wide as its words, never the whole chat (15 Nov 2026, Martin). */}
      <div
        className={clsx(
          "w-fit min-w-0 max-w-[85%] rounded-xl",
          pad ? "px-2.5 py-1.5" : "px-3 py-2",
          sol
            ? "bg-sun ring-1 ring-sun-line/25"
            : theirs
              ? "bg-sun-line/20 text-ink"
              : sent
                ? "bg-primary text-primary-ink"
                : "bg-surface-2",
        )}
      >
        <p className="flex items-baseline gap-1.5">
          {sol && <SolIcon className="size-3.5 shrink-0 self-center text-sun-ink" />}
          {(theirs || sent) && <MessageSquare className="size-3.5 shrink-0 self-center opacity-70" aria-hidden />}
          <span className={clsx("font-semibold", sol ? "text-sun-ink" : sent ? "text-primary-ink" : "text-ink")}>
            {writerName(l.by, customer)}
          </span>
          {l.kind === "note" && <span className="text-[11px] text-sun-ink/80">note</span>}
          {theirs && <span className="text-[11px] text-ink-2">customer · by text</span>}
          {sent && <span className="text-[11px] opacity-75">texted {writerName(CUSTOMER_WRITER, customer)}</span>}
          <span className={clsx("ml-auto shrink-0 pl-3 text-[11px]", sent ? "opacity-75" : theirs ? "text-ink-2" : "text-muted")}>
            {agoWords(l.at)}
          </span>
        </p>
        <p className={clsx("whitespace-pre-wrap break-words", sent ? "text-primary-ink" : "text-ink", pad && "line-clamp-3")}>
          {/* A web address in it can be pressed (17 Nov 2026, Martin: a Meet link he had to copy and paste). */}
          {linkRuns(l.text).map((r, i) =>
            r.href ? (
              <a
                key={i}
                href={r.href}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all underline decoration-sun-line underline-offset-2 hover:no-underline"
              >
                {r.text}
              </a>
            ) : (
              <span key={i}>{r.text}</span>
            ),
          )}
        </p>
        {l.meeting && !pad && <MeetingCard id={l.meeting} />}
        {onReply && !pad && (
          <button
            type="button"
            onClick={onReply}
            className="mt-1 text-[12px] font-medium text-ink underline decoration-sun-line underline-offset-2 hover:no-underline"
          >
            Reply by text
          </button>
        )}
      </div>
    </li>
  );
}

/** One of Sol's requests: what he wants, the customer's words, one button to act, and Mark done. */
function AskCard(props: { line: DealLine; jobId: string; pad?: boolean; onSettle: (id: string, done: boolean) => Promise<void> }) {
  const { line: l, jobId, pad } = props;
  const ask = l.ask!;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // What it rests on is a press away (12 Nov 2026, Martin: "its too much. just ask for whats needed").
  const [showWhy, setShowWhy] = useState(false);
  const type = ASK_TYPES[ask.type];
  const head = askHeadline(l);
  const HeadIcon =
    ask.type === "design"
      ? PencilRuler
      : ask.type === "price"
        ? Tag
        : ask.type === "reply"
          ? MessageSquare
          : ask.type === "book"
            ? CalendarCheck
            : Users;
  // Reply opens the customer's chat on the deal; Book the install opens the deal's details, where the day is set.
  const goTo = ask.type === "reply" ? `/design/deals/${jobId}?tab=chat` : ask.type === "book" ? `/design/deals/${jobId}?tab=details` : null;
  const done = ask.done;
  const settle = async (to: boolean) => {
    setBusy(true);
    await props.onSettle(l.id, to);
    setBusy(false);
  };
  return (
    // Sol's message in the chat, as his other lines are (26 Nov 2026, Martin: it sat squashed in a box of its own
    // above the chat): his name, what he needs, then its buttons under it.
    <li
      className={clsx(
        "w-fit min-w-0 max-w-[92%] rounded-xl",
        pad ? "px-2.5 py-1.5 text-[12.5px]" : "px-3 py-2 text-[13.5px]",
        done ? "bg-surface-2" : "bg-sun ring-1 ring-sun-line/25",
      )}
    >
      {/* Why it's there first, large (4 Dec 2026, Martin: a block of the customer's words hid "Design required"):
          the headline, then one quiet line, then its buttons; the customer's own words wait behind Context. */}
      <p className="flex items-center gap-2">
        <span
          className={clsx(
            "inline-flex items-center gap-1.5 font-semibold text-ink",
            pad ? "text-[13px]" : "text-[15px]",
            done && "text-ink-2 line-through decoration-ink-2/40",
          )}
        >
          <HeadIcon className="size-4 text-sun-ink" aria-hidden />
          {head.headline}
        </span>
        <span className="ml-auto shrink-0 pl-3 text-[11px] text-muted">{agoWords(l.at)}</span>
      </p>
      {head.detail && (
        <p className={clsx("mt-0.5 text-[12.5px] text-ink-2", pad && "line-clamp-1")}>
          {head.detail} <span className="text-muted">· Sol, {type.forWho}</span>
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {done ? (
          <>
            <span className="inline-flex items-center gap-1 text-[12px] text-positive">
              <Check className="size-3.5" /> Done by {writerName(done.by)}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void settle(false)}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-2 hover:text-ink"
            >
              <RotateCcw className="size-3" /> Open again
            </button>
          </>
        ) : (
          <>
            {ask.type === "design" && type.action && (
              <button
                type="button"
                onClick={() => openDesigner(briefHref(jobId, l.id), router)}
                className="inline-flex h-7 items-center gap-1.5 rounded-full bg-primary px-3 text-[12px] font-medium text-primary-ink hover:brightness-110"
              >
                <PencilRuler className="size-3.5" /> Open the designer
              </button>
            )}
            {goTo && type.action && (
              <button
                type="button"
                onClick={() => router.push(goTo)}
                className="inline-flex h-7 items-center gap-1.5 rounded-full bg-primary px-3 text-[12px] font-medium text-primary-ink hover:brightness-110"
              >
                <HeadIcon className="size-3.5" /> {ask.type === "reply" ? `Reply to ${head.detail.split(/['’ ]/)[0]}` : type.action}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void settle(true)}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-surface px-3 text-[12px] font-medium text-ink ring-1 ring-line hover:ring-ink-2 disabled:text-muted"
            >
              <Check className="size-3.5" /> Done
            </button>
          </>
        )}
        {!pad && ask.why.length > 0 && (
          <button
            type="button"
            onClick={() => setShowWhy((w) => !w)}
            aria-expanded={showWhy}
            className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-sun-ink hover:bg-sun-line/10 hover:text-ink"
          >
            Context
            <ChevronDown className={clsx("size-3.5 transition-transform", showWhy && "rotate-180")} aria-hidden />
          </button>
        )}
      </div>
      {!pad && ask.why.length > 0 && showWhy && (
        <ul className="mt-2.5 space-y-2">
          {ask.why.map((q, i) => (
            <WhyQuote key={i} text={quoteWords(q.text)} where={q.where} when={saidWhen(q.at)} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** One of the customer's lines a request rests on: where and when first, then the words, a few lines until opened. */
function WhyQuote({ text, where, when }: { text: string; where: string; when: string }) {
  const [all, setAll] = useState(false);
  const long = text.length > 220;
  return (
    <li className="rounded-lg bg-surface px-3 py-2 ring-1 ring-line">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">
        {where.replace(/^(in|on) the /, "")} · {when}
      </p>
      <p className={clsx("mt-1 text-[12.5px] leading-[1.5] text-ink-2 [overflow-wrap:anywhere]", long && !all && "line-clamp-3")}>{text}</p>
      {long && (
        <button type="button" onClick={() => setAll((a) => !a)} className="mt-0.5 text-[11.5px] font-medium text-sun-ink hover:text-ink">
          {all ? "Show less" : "Show all"}
        </button>
      )}
    </li>
  );
}

/** The pad's box when the pad is a glance: a press or the first key opens the deal's chat with it. */
function OpenBox({ onOpen }: { onOpen: (typed: string) => void }) {
  return (
    <div className="flex items-center gap-1.5 rounded-2xl bg-surface px-2.5 py-1.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-sun-line">
      <input
        aria-label="Write to the team on this deal"
        placeholder="Note to the team, or @Sol…"
        value=""
        onFocus={() => onOpen("")}
        onChange={(e) => onOpen(e.target.value)}
        className="min-h-[28px] flex-1 bg-transparent py-1 text-[13px] text-ink placeholder:text-muted focus:outline-none"
      />
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-muted" aria-hidden>
        <SendHorizonal className="size-4" />
      </span>
    </div>
  );
}

/** The box: Enter sends, Shift+Enter a new line; "@" offers the business's people and Sol. */
function Composer(props: {
  pad?: boolean;
  people: Person[];
  onNeedPeople: () => void;
  onSend: (text: string) => Promise<boolean>;
  startText?: string;
  autoFocus?: boolean;
  /** Set while the box texts the customer: no @ offers, and it says who it goes to. */
  text?: { who: string };
}) {
  const [text, setText] = useState(props.startText ?? "");
  const [busy, setBusy] = useState(false);
  const [caret, setCaret] = useState(0);
  const box = useRef<HTMLTextAreaElement>(null);
  const { autoFocus } = props;
  useLayoutEffect(() => {
    if (!autoFocus) return;
    // Focused as it appears, so keys typed straight after opening land in it; the caret after any words carried in.
    const end = box.current?.value.length ?? 0;
    box.current?.focus();
    box.current?.setSelectionRange(end, end);
  }, [autoFocus]);
  const tag = props.text ? null : typingMention(text, caret);
  const offered = tag
    ? [SOL_PERSON, ...props.people]
        .filter((p) => {
          const q = tag.query.toLowerCase();
          return (
            !q || handleOf(p.email).startsWith(q) || p.name.toLowerCase().startsWith(q) || (p.email === SOL_WRITER && "sol".startsWith(q))
          );
        })
        .slice(0, 6)
    : [];
  // The name lit in the list: Tab or Enter takes it, the arrows move it (16 Nov 2026, Martin: "press tab to select him").
  const [hi, setHi] = useState(0);
  const lit = offered.length ? Math.min(hi, offered.length - 1) : 0;
  const pick = (p: Person) => {
    setHi(0);
    if (!tag) return;
    const put = p.email === SOL_WRITER ? "@Sol " : mentionText(p.email);
    const next = text.slice(0, tag.start) + put + text.slice(caret);
    setText(next);
    const at = tag.start + put.length;
    window.setTimeout(() => {
      box.current?.focus();
      box.current?.setSelectionRange(at, at);
      setCaret(at);
    }, 0);
  };
  const send = async () => {
    const words = text.trim();
    if (!words || busy) return;
    setBusy(true);
    const ok = await props.onSend(words);
    setBusy(false);
    if (ok) setText("");
  };
  return (
    <div className="relative">
      {offered.length > 0 && (
        <ul className="absolute bottom-full left-0 z-20 mb-1 w-56 overflow-hidden rounded-xl bg-surface py-1 shadow-lg ring-1 ring-line">
          {offered.map((p, i) => (
            <li key={p.email}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(p);
                }}
                onMouseEnter={() => setHi(i)}
                className={clsx(
                  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] text-ink",
                  i === lit ? "bg-surface-2" : "hover:bg-surface-2",
                )}
              >
                {p.email === SOL_WRITER ? <SolIcon className="size-3.5 text-sun-line" /> : null}
                <span className="font-medium">{p.name}</span>
                {p.email !== SOL_WRITER && <span className="truncate text-[11.5px] text-muted">@{handleOf(p.email)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-1.5 rounded-2xl bg-surface px-2.5 py-1.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-sun-line">
        <textarea
          ref={box}
          rows={1}
          value={text}
          aria-label={props.text ? `A text to ${props.text.who}` : "Write to the team"}
          maxLength={props.text ? TEXT_MAX : undefined}
          placeholder={
            props.text
              ? `Text ${props.text.who}…`
              : props.pad
                ? "Note to the team, or @Sol…"
                : "Write to the team on this deal… (@ to bring someone in)"
          }
          onFocus={props.onNeedPeople}
          onChange={(e) => {
            setText(e.target.value);
            setCaret(e.target.selectionStart ?? e.target.value.length);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
          onKeyDown={(e) => {
            if (offered.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              setHi((h) => (Math.min(h, offered.length - 1) + (e.key === "ArrowDown" ? 1 : offered.length - 1)) % offered.length);
              return;
            }
            if (offered.length && (e.key === "Tab" || (e.key === "Enter" && !e.shiftKey))) {
              e.preventDefault();
              pick(offered[lit]);
              return;
            }
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          className={clsx(
            "max-h-32 min-h-[28px] flex-1 resize-none bg-transparent py-1 text-ink placeholder:text-muted focus:outline-none",
            props.pad ? "text-[13px]" : "text-[14px]",
          )}
        />
        <button
          type="button"
          aria-label="Send"
          disabled={busy || !text.trim()}
          onClick={() => void send()}
          className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-ink transition hover:brightness-110 disabled:bg-surface-2 disabled:text-muted"
        >
          <SendHorizonal className="size-4" />
        </button>
      </div>
    </div>
  );
}
