"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, Copy, ExternalLink, FileText, Send, Trash2, Upload, X } from "lucide-react";
import clsx from "clsx";
import { CHART_TONES, chartColours } from "@/lib/domain/design/proposal-charts";
import {
  CHART_STYLES,
  FONTS,
  IMAGE_LIMITS,
  PALETTES,
  TEMPLATES,
  VALID_DAYS,
  themeVars,
  type BrandImage,
  type BrandKit,
  type ImageKind,
} from "@/lib/domain/design/brand";
import {
  recommendedGoal,
  viewForChoice,
  type OptionKey,
  type ProposalChoice,
  type ProposalState,
  type ProposalStatus,
  type ProposalView,
} from "@/lib/domain/design/proposal";
import { firstTemplate } from "@/lib/domain/design/send-message";
import { NoteHelp } from "./note-help";
import { dollars, shortDate } from "@/lib/services/crm";
import {
  BRAND_TERMS_URL,
  addBrandImage,
  brandImageUrl,
  fullLink,
  loadBrand,
  loadProposal,
  previewProposal,
  proposalScreen,
  publishProposal,
  removeBrandImage,
  saveBrand,
  withdrawProposal,
} from "@/lib/services/proposals";
import { PATHS, ui } from "./design-shell";
import { OrderSettings } from "./proposal-extras";
import { ChatDock, ChatGreeting, DealChat, useCustomerChat } from "./chat-panel";
import { useDesignAccount } from "./design-account";
import { DepositLine } from "./deposit-panel";
import { ChartThumb, TemplateThumb } from "./proposal-thumbs";
import { ProposalPage } from "./proposal-view";
import { BuilderPanel, Hint, useProposalBuilder } from "./proposal-builder";
import { PriceCheck } from "./design-quote";
import { UnsavedDesign } from "./unsaved-design";
import { DatasheetCheck } from "./proposal-datasheets";
import { ProposalInsightsCard } from "./proposal-insights-card";
import type { ProductSheetStanding } from "@/lib/domain/design/proposal-datasheets";
import { priceAdvice } from "@/lib/domain/design/price-check";
import { usePricePoints } from "@/lib/services/price-check";
import { firstNameToSay } from "@/lib/domain/real-name";

const STATE_WORDS: Record<ProposalState, string> = {
  live: "With the customer",
  accepted: "Accepted",
  lapsed: "Price lapsed",
  withdrawn: "Withdrawn",
};

/** Where one version stands, in a line: "With the customer · opened 12 Oct 2026". */
function standing(p: ProposalStatus): string {
  if (p.state === "accepted") return `Accepted by ${p.acceptedName ?? "the customer"} on ${shortDate(p.acceptedAt ?? p.publishedAt)}`;
  if (p.state === "withdrawn") return "Withdrawn: the link shows only how to reach you";
  if (p.state === "lapsed") return `The price lapsed on ${shortDate(p.validUntil)}`;
  return p.openedAt ? `Opened by the customer on ${shortDate(p.openedAt)}` : "Not opened yet";
}

/** Copies a proposal's private link, in full, and says so for a moment. */
function CopyLink({ path, className, label }: { path: string; className?: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className ?? ui.quiet}
      onClick={() => {
        void navigator.clipboard?.writeText(fullLink(path)).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        });
      }}
    >
      <Copy className="size-4" aria-hidden /> {copied ? "Copied" : (label ?? "Copy the customer's link")}
    </button>
  );
}

/**
 * "Send to customer": the job's conversation in a panel over the screen,
 * with a ready-written message in the box to start from (a choice of
 * drafts, filled in for this customer), which can be changed before it goes.
 * Sent, it is the business's latest message: at the top of the customer's
 * proposal, in their chat, and emailed to them with the link when the
 * business has that on. The panel stays open on the conversation, saying
 * whether the email went.
 */
function SendToCustomer(props: {
  jobId: string;
  view: ProposalView;
  latest: ProposalStatus;
  sentBefore: boolean;
  /** Whether Sol answers this business's customers in the chat: the indicative message then says so. */
  assistant: boolean;
  onClose: () => void;
}) {
  const { view, latest } = props;
  const first = firstNameToSay(view.customer.name);
  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && props.onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [props]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30" onClick={props.onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Send the proposal to ${view.customer.name}`}
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-surface shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <p className={ui.eyebrow}>Send to customer</p>
            <h2 className="mt-1 text-[18px] leading-snug text-ink">A message to {view.customer.name}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              It goes into your conversation with them: at the top of their proposal, in its chat, and by email with the link when emailing
              replies is on.
            </p>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            aria-label="Close"
            className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="flex-1 px-5 py-4">
          <DealChat
            jobId={props.jobId}
            compact
            drafts={{
              fill: { first, business: view.business.name, until: shortDate(latest.validUntil), assistant: props.assistant },
              start: firstTemplate(props.sentBefore, latest.indicative),
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4">
          <CopyLink path={latest.path} className={ui.quiet} />
          <Link href={`${PATHS.settings}/signed-emails`} className={clsx(ui.link, "self-center text-xs")}>
            Emailing replies
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * The proposal block on a deal's page: whether one is out, where it stands,
 * and the way to the screen that previews and sends it.
 */
/**
 * A deal's proposal in a card. With `statusOnly` (the deal page, where the Proposal round opens the proposal) there is
 * no button, and nothing at all until one has been sent: what was sent, where it stands and its deposit.
 */
export function DealProposal({ jobId, hasDesign, statusOnly = false }: { jobId: string; hasDesign: boolean; statusOnly?: boolean }) {
  const [versions, setVersions] = useState<ProposalStatus[] | null>(null);
  const [account] = useDesignAccount();
  // Marking a deposit received is for an admin or finance person (who may change prices and settings, 26 Nov 2026,
  // Martin); the server checks it again.
  const mayMark = Boolean(account?.signedIn && (account.may?.prices ?? true));
  useEffect(() => {
    let gone = false;
    void loadProposal(jobId).then((res) => !gone && setVersions(res.ok ? res.versions : []));
    return () => {
      gone = true;
    };
  }, [jobId]);
  const latest = versions?.[0];
  if (statusOnly && !latest) return null;
  return (
    <div
      className={clsx(
        "border-t border-line px-5 py-4",
        latest?.state === "accepted" && "border-l-[3px] border-l-positive bg-positive-soft/40",
      )}
    >
      <p className={ui.eyebrow}>Proposal</p>
      {latest ? (
        <>
          <p className="mt-1.5 text-sm text-ink">
            {latest.indicative ? "Indicative · " : ""}
            {latest.state === "accepted" ? (
              <span className="rounded-full bg-positive px-2 py-0.5 text-[12px] font-semibold text-white">{STATE_WORDS[latest.state]}</span>
            ) : (
              STATE_WORDS[latest.state]
            )}{" "}
            <span className="tabular-nums text-ink-2">· {dollars(latest.youPay)}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted">{standing(latest)}</p>
          {latest.deposit && <DepositLine jobId={jobId} deposit={latest.deposit} mayMark={mayMark} onChange={setVersions} />}
        </>
      ) : (
        <p className="mt-1.5 text-xs text-muted">
          {hasDesign
            ? "None sent yet. It is worked out from the saved design and your prices."
            : "Design the roof first: a proposal is worked out from the design."}
        </p>
      )}
      {!statusOnly && (
        <Link
          href={proposalScreen(jobId)}
          className={clsx(ui.quiet, "mt-3 w-full", !hasDesign && "pointer-events-none text-muted")}
          aria-disabled={!hasDesign}
        >
          <FileText className="size-4" aria-hidden /> {latest ? "View proposal" : "Create proposal"}
        </Link>
      )}
    </div>
  );
}

/**
 * Previewing and sending a deal's proposal (/design/deals/<id>/proposal).
 * Down the left, the three choices (template, how long the price stands, a
 * note), what has been sent and its private link; beside them, the proposal
 * exactly as the customer will see it. Every figure in the preview is worked
 * out on the server from the saved design: this screen never holds a cost.
 */
export function ProposalStudio({ jobId }: { jobId: string }) {
  const [choice, setChoice] = useState<Partial<ProposalChoice>>({});
  const [view, setView] = useState<ProposalView | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [projectVersion, setProjectVersion] = useState<number | null>(null);
  const [versions, setVersions] = useState<ProposalStatus[]>([]);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const latest = versions[0];
  // The deal has no saved design: its designer may still hold one as a draft (UnsavedDesign).
  const noDesign = problems.some((p) => p.startsWith("This deal has no roof design yet"));
  const [account] = useDesignAccount();
  const mayMark = Boolean(account?.signedIn && (account.may?.prices ?? true));
  const [sending, setSending] = useState(false);
  // After publishing, the screen goes down to the Sent part (24 Nov 2026, Martin: on a phone it stayed on the button).
  const sentRef = useRef<HTMLDivElement>(null);
  const [justPublished, setJustPublished] = useState(false);
  const [assistant, setAssistant] = useState(false);
  // The builder (15 Nov 2026, Martin): off until turned on, since a proposal is usually sent as it is.
  const [building, setBuilding] = useState(false);
  // On a phone the publish-and-send column and the page take turns (27 Nov 2026, Martin: "It takes a lot of scrolling to
  // get down to the proposal"): the page shows first, and Publish or Send is one press away in the switch.
  const [phonePane, setPhonePane] = useState<"send" | "page">("page");
  const [customAllowed, setCustomAllowed] = useState(true);
  // Sol's price check (18 Nov 2026, Martin: "add the price check to the proposal screen too"): only for a member who
  // sees costs, from the margin the preview gives them and the business's own proposals.
  const [pricing, setPricing] = useState<{ marginShare: number; floor: number } | null>(null);
  // What the configurator left out and why (25 Nov 2026, Martin: storage wouldn't step down, no other panels or inverters).
  const [skipped, setSkipped] = useState<string[]>([]);
  // The quoted products and whether each one's datasheet goes with the proposal (26 Nov 2026).
  const [sheets, setSheets] = useState<ProductSheetStanding[]>([]);
  const points = usePricePoints(Boolean(pricing));
  // The preview's conversation: empty, taking nothing, so the business sees where its message will show.
  const previewChat = useCustomerChat({ business: view?.business.name ?? "", phone: view?.business.phone });

  // The preview follows the choices, a moment after the last change (the note is typed a letter at a time).
  const asked = useRef(0);
  const refresh = useCallback(
    async (next: Partial<ProposalChoice>) => {
      const mine = ++asked.current;
      const res = await previewProposal(jobId, next);
      if (mine !== asked.current) return;
      setLoaded(true);
      if (!res.ok) return setStatus({ text: res.message, error: true });
      setView(res.view);
      setProblems(res.problems);
      setProjectVersion(res.projectVersion);
      setAssistant(Boolean(res.assistant));
      setCustomAllowed(res.customAllowed !== false);
      setPricing(res.pricing ?? null);
      setSkipped(res.configuratorSkipped ?? []);
      setSheets(res.datasheets ?? []);
      if (res.choice) setChoice((current) => ({ ...res.choice, ...current }));
    },
    [jobId],
  );
  useEffect(() => {
    // The first preview is asked of the server: its state is set when the answer arrives, not in the effect itself.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh({});
    void loadProposal(jobId).then((res) => res.ok && setVersions(res.versions));
  }, [jobId, refresh]);
  const change = (patch: Partial<ProposalChoice>) => {
    const next = { ...choice, ...patch };
    setChoice(next);
    const mine = ++asked.current;
    window.setTimeout(() => mine === asked.current && void refresh(next), "note" in patch ? 500 : 0);
  };

  const publish = async () => {
    if (projectVersion === null) return;
    if (
      latest?.state === "accepted" &&
      !window.confirm("The customer has accepted the proposal they were sent. Send a new version in its place?")
    )
      return;
    setBusy(true);
    const res = await publishProposal(jobId, { ...choice, projectVersion });
    setBusy(false);
    if (!res.ok) return setStatus({ text: res.message, error: true });
    setVersions(res.versions);
    setStatus(null);
    setJustPublished(true);
    // Once the Sent part is drawn with the new version, bring it into view.
    window.setTimeout(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      sentRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }, 60);
  };
  const withdraw = async () => {
    if (!window.confirm("Take this proposal back? Its link will then show only how to reach you.")) return;
    const res = await withdrawProposal(jobId);
    if (!res.ok) return setStatus({ text: res.message, error: true });
    setVersions(res.versions);
    setJustPublished(false);
    setStatus({ text: "Withdrawn." });
  };
  const out = latest && latest.state !== "withdrawn";
  const advice =
    pricing && view && view.system.kw > 0
      ? priceAdvice(
          { kw: view.system.kw, batteryKwh: view.system.batteryKwh, youPay: view.price.youPay, marginShare: pricing.marginShare },
          points,
          pricing.floor,
          new Date(),
          jobId,
        )
      : [];
  const builder = useProposalBuilder(building, view, setView, () => void refresh(choice));
  // With a choice of systems, the one picked on the page shows through it, as it does for the customer (19 Nov 2026,
  // Martin: "the proposal contents should change in the proposal builder when i click on a different proposal option").
  const [picked, setPicked] = useState<OptionKey | null>(null);
  const chosen = view ? (view.options?.some((o) => o.goal === picked) ? picked : recommendedGoal(view)) : null;

  // With nothing to show yet (still working it out, or it can't be priced), the column says why.
  const pane = view ? phonePane : "send";
  const sendWord = out ? "Send" : "Publish";
  const showPage = (on: boolean) => {
    setBuilding(on);
    setPhonePane("page");
  };

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      {/* On a phone, one switch for the three: publish and send, the page, and the builder. */}
      <div className="sticky top-2 z-40 mx-auto mt-3 flex w-fit items-center gap-1 rounded-full bg-surface p-1 shadow-[var(--shadow-lift)] ring-1 ring-line lg:hidden">
        <button
          type="button"
          aria-pressed={pane === "send"}
          onClick={() => setPhonePane("send")}
          className={clsx(
            "relative flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium",
            pane === "send" ? "bg-ink text-white" : "text-ink-2",
          )}
        >
          <Send className="size-3.5" aria-hidden /> {sendWord}
          {problems.length > 0 && <span className="absolute right-1 top-1 size-2 rounded-full bg-sun-line" aria-label="Needs a look" />}
        </button>
        {(
          [
            [false, "Preview"],
            [true, "Builder"],
          ] as const
        ).map(([on, name]) => (
          <button
            key={name}
            type="button"
            disabled={!view}
            aria-pressed={pane === "page" && building === on}
            onClick={() => showPage(on)}
            className={clsx(
              "rounded-full px-4 py-1.5 text-sm font-medium disabled:text-muted",
              pane === "page" && building === on ? (on ? "bg-sun-line text-white" : "bg-ink text-white") : "text-ink-2",
            )}
          >
            {name}
          </button>
        ))}
      </div>
      {/* Beside the page it stays put with a scroll of its own, so its choices are in reach wherever the page is. */}
      <aside
        className={clsx(
          "w-full shrink-0 border-b border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh lg:w-[340px] lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r",
          pane !== "send" && "max-lg:hidden",
        )}
        aria-label="Proposal"
      >
        <div className="space-y-5 px-5 py-5">
          <Link href={`${PATHS.deals}/${jobId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:underline">
            <ChevronLeft className="size-4" aria-hidden /> Back to the deal
          </Link>
          <div>
            <p className={ui.eyebrow}>Proposal</p>
            <h1 className="mt-1 flex items-center gap-1.5 text-[20px] leading-snug tracking-tight text-ink">
              {building ? "Build your proposal" : "Preview and send"}
              {building && (
                <Hint>
                  Changes are saved for your proposals from now on. A proposal already sent stays as it was until you publish again.
                </Hint>
              )}
            </h1>
            {!building && (
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Worked out from the saved design, the customer&apos;s bill and your prices. Your costs and margin are never in it.
              </p>
            )}
          </div>

          {status && (
            <p className={clsx("text-sm", status.error ? "text-danger" : "text-positive")} role="status">
              {status.text}
            </p>
          )}
          {problems.length > 0 && (
            <div className="rounded-md border border-sun-line bg-sun p-3 text-sm text-sun-ink" role="alert">
              <p className="font-medium">It can&apos;t be sent yet</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <Link
                href={`${PATHS.designer}?job=${jobId}${noDesign ? "" : "&side=quote"}`}
                className="mt-2 inline-block font-medium underline underline-offset-4"
              >
                {noDesign ? "Open the designer" : "Open the quote"}
              </Link>
              {noDesign && <UnsavedDesign jobId={jobId} onSaved={() => void refresh(choice)} />}
            </div>
          )}

          {!building && skipped.length > 0 && problems.length === 0 && (
            <div className="rounded-md border border-line bg-surface p-3 text-xs text-ink-2">
              <p className="font-medium text-ink">The configurator can&apos;t offer these yet</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {skipped.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <p className="mt-1.5 text-muted">
                Give the product a cost on your price lists (or type one in the quote), then publish again.
              </p>
            </div>
          )}

          {!building && problems.length === 0 && <DatasheetCheck products={sheets} onFound={() => void refresh(choice)} />}

          {!building && advice.length > 0 && (
            <div className="-mt-2">
              <PriceCheck advice={advice} typed={0} />
              {view?.options && view.options.length > 1 && (
                <p className="mt-1 text-[10px] text-muted">Checked on the system you recommend.</p>
              )}
            </div>
          )}

          {building ? (
            <BuilderPanel builder={builder} customAllowed={customAllowed} />
          ) : (
            <>
              <fieldset>
                <legend className={ui.label}>What it is</legend>
                <div className="mt-1.5 space-y-1.5" role="radiogroup">
                  {[
                    {
                      on: true,
                      name: "Indicative",
                      blurb: "For a new lead: the systems to compare, their thoughts in the chat, then a site visit. It can't be accepted.",
                    },
                    {
                      on: false,
                      name: "Final",
                      blurb: "After the site visit: the customer can accept it, with your payment terms and conditions.",
                    },
                  ].map((kind) => (
                    <label
                      key={kind.name}
                      className={clsx(
                        "flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2.5",
                        Boolean(choice.indicative) === kind.on ? "border-ink bg-surface-2" : "border-line hover:border-line-strong",
                      )}
                    >
                      <input
                        type="radio"
                        name="kind"
                        className="mt-1 accent-[var(--primary)]"
                        checked={Boolean(choice.indicative) === kind.on}
                        onChange={() => change({ indicative: kind.on })}
                      />
                      <span>
                        <span className="block text-sm font-medium text-ink">{kind.name}</span>
                        <span className="block text-xs text-muted">{kind.blurb}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className={ui.label}>Template</legend>
                <div className="mt-1.5 space-y-1.5">
                  {TEMPLATES.map((t) => (
                    <label
                      key={t.id}
                      className={clsx(
                        "flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2.5",
                        choice.template === t.id ? "border-ink bg-surface-2" : "border-line hover:border-line-strong",
                      )}
                    >
                      <input
                        type="radio"
                        name="template"
                        className="sr-only"
                        checked={choice.template === t.id}
                        onChange={() => change({ template: t.id })}
                      />
                      {view && (
                        <span className="w-12 shrink-0">
                          <TemplateThumb template={t.id} theme={view.theme} />
                        </span>
                      )}
                      <span>
                        <span className="block text-sm font-medium text-ink">{t.name}</span>
                        <span className="block text-xs text-muted">{t.blurb}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* The configurator's deposit and announcement (19 Nov 2026, Martin), the business's own settings. */}
              <OrderSettings onChanged={() => void refresh(choice)} />

              <label className={ui.label}>
                The price stands for
                <select
                  className={clsx(ui.input, "mt-1.5 appearance-auto")}
                  value={choice.validDays ?? ""}
                  onChange={(e) => change({ validDays: Number(e.target.value) as ProposalChoice["validDays"] })}
                >
                  {VALID_DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d} days
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <label className={ui.label}>
                  A note to the customer (optional)
                  <textarea
                    className={clsx(ui.input, "mt-1.5 min-h-24 py-2")}
                    maxLength={1200}
                    value={choice.note ?? ""}
                    onChange={(e) => change({ note: e.target.value })}
                  />
                </label>
                {view && (
                  <NoteHelp
                    note={choice.note ?? ""}
                    onNote={(note) => change({ note })}
                    first={view.customer.name.trim().split(/\s+/)[0] ?? ""}
                    business={view.business.name}
                    validDays={choice.validDays ?? 14}
                    start={firstTemplate(versions.length > 0, Boolean(choice.indicative))}
                  />
                )}
              </div>

              <button
                type="button"
                className={clsx(ui.primary, "w-full")}
                disabled={busy || !view || projectVersion === null}
                onClick={() => void publish()}
              >
                {busy
                  ? "Publishing…"
                  : out
                    ? latest.openedAt || latest.acceptedAt
                      ? "Publish a new version"
                      : "Publish these changes"
                    : "Publish"}
              </button>
              <p className="text-xs leading-relaxed text-muted">
                Publishing keeps a fixed copy at a private link. Nothing goes to the customer until you press Send to customer. Colours,
                logo and wording come from{" "}
                <Link href={PATHS.brand} className={ui.link}>
                  your proposal branding
                </Link>
                .
              </p>
            </>
          )}

          {latest && (
            <div ref={sentRef} className="scroll-mt-4 space-y-2.5 border-t border-line pt-4">
              <p className={ui.eyebrow}>Sent</p>
              {justPublished && (
                <p className="text-sm font-medium text-positive" role="status">
                  Published. Now send it to your customer, with a message.
                </p>
              )}
              <p className="text-sm text-ink">
                {STATE_WORDS[latest.state]} <span className="tabular-nums text-ink-2">· {dollars(latest.youPay)}</span>
              </p>
              <p className="text-xs text-muted">
                {latest.version > 1 ? `Version ${latest.version}, published` : "Published"} {shortDate(latest.publishedAt)}.{" "}
                {standing(latest)}.{latest.state === "live" ? ` The price stands until ${shortDate(latest.validUntil)}.` : ""}
              </p>
              {latest.deposit && <DepositLine jobId={jobId} deposit={latest.deposit} mayMark={mayMark} onChange={setVersions} />}
              {out && (
                <>
                  {/* The signal orange (Martin: the graphite one was easy to skip past; it's the step that reaches the customer). */}
                  <button
                    type="button"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-sun-line px-4 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(255,90,31,0.28)] hover:brightness-105"
                    onClick={() => setSending(true)}
                  >
                    <Send className="size-4" aria-hidden /> Send to customer
                  </button>
                  <CopyLink path={latest.path} className={clsx(ui.quiet, "w-full")} />
                  <a href={latest.path} target="_blank" rel="noreferrer" className={clsx(ui.quiet, "w-full")}>
                    <ExternalLink className="size-4" aria-hidden /> Open it as the customer sees it
                  </a>
                  {/* The configurator (19 Nov 2026, Martin): the same proposal as Tesla would sell it, at its own link
                      beside the page, never in place of it. A proposal with nothing to vary opens its page instead. */}
                  <a href={`${latest.path}/configure`} target="_blank" rel="noreferrer" className={clsx(ui.quiet, "w-full")}>
                    <ExternalLink className="size-4" aria-hidden /> Open the configurator (new)
                  </a>
                  <CopyLink path={`${latest.path}/configure`} label="Copy the configurator link" className={clsx(ui.quiet, "w-full")} />
                  <button
                    type="button"
                    onClick={() => void withdraw()}
                    className="text-xs font-medium text-ink-2 underline underline-offset-4 hover:text-danger"
                  >
                    Take it back
                  </button>
                </>
              )}
              {versions.length > 1 && (
                <ul className="space-y-1 pt-1 text-xs text-muted">
                  {versions.slice(1).map((v) => (
                    <li key={v.version}>
                      Version {v.version} · {shortDate(v.publishedAt)} · {dollars(v.youPay)}
                      {v.acceptedAt ? " · accepted" : v.openedAt ? " · opened" : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {/* What the customer read and pressed on it (30 Nov 2026). */}
          {latest && <ProposalInsightsCard jobId={jobId} refreshKey={latest.version} />}
        </div>
      </aside>

      <div className={clsx("min-w-0 flex-1 bg-surface-2 p-3 sm:p-6", pane === "send" && "max-lg:hidden")}>
        {/* Preview or Builder: the builder is turned on, never on by itself. */}
        <div className="sticky top-3 z-40 mx-auto mb-4 hidden w-fit items-center lg:flex gap-1 rounded-full bg-surface p-1 shadow-[var(--shadow-lift)] ring-1 ring-line">
          {(
            [
              [false, "Preview"],
              [true, "Builder"],
            ] as const
          ).map(([on, name]) => (
            <button
              key={name}
              type="button"
              aria-pressed={building === on}
              onClick={() => setBuilding(on)}
              className={clsx(
                "rounded-full px-4 py-1.5 text-sm font-medium",
                building === on ? (on ? "bg-sun-line text-white" : "bg-ink text-white") : "text-ink-2 hover:text-ink",
              )}
            >
              {name}
            </button>
          ))}
        </div>
        {view ? (
          <div
            className={clsx(
              "mx-auto max-w-4xl rounded-lg shadow-[var(--shadow-lift)] ring-1",
              // The builder's tools sit just outside each block, so the page doesn't clip them; and it is ringed in the signal colour.
              building ? "ring-2 ring-sun-line/50" : "overflow-hidden ring-line",
            )}
          >
            <ProposalPage
              build={building && builder.ready ? builder.hooks : undefined}
              view={viewForChoice(view, chosen)}
              choice={{ chosen, onChoose: setPicked }}
              state="live"
              accepted={null}
              urls={{
                image: brandImageUrl,
                roof: view.roof.picture
                  ? `/api/design/roof/nearmap/picture?lat=${view.roof.lat.toFixed(6)}&lng=${view.roof.lng.toFixed(6)}&survey=${encodeURIComponent(view.roof.picture)}`
                  : `/api/design/roof?lat=${view.roof.lat.toFixed(6)}&lng=${view.roof.lng.toFixed(6)}`,
                pdf: null,
                terms: BRAND_TERMS_URL,
              }}
              greeting={<ChatGreeting chat={previewChat} />}
              chat={<ChatDock chat={previewChat} />}
            />
          </div>
        ) : (
          <p className="px-4 py-16 text-center text-sm text-muted">
            {loaded ? "There is nothing to preview yet. See what's needed on the left." : "Working the proposal out…"}
          </p>
        )}
      </div>
      {sending && view && latest && out && (
        <SendToCustomer
          jobId={jobId}
          view={view}
          latest={latest}
          sentBefore={versions.length > 1}
          assistant={assistant}
          onClose={() => setSending(false)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Branding
// ---------------------------------------------------------------------------

const KIND_WORDS: Record<ImageKind, { title: string; help: string }> = {
  logo: { title: "Logo", help: "Shown at the top of every proposal and in the PDF. A PNG with a see-through background works best." },
  cover: { title: "Cover photo", help: "Across the top of the Classic template and the PDF's first page. A wide photo of your work." },
  photo: { title: "Photos", help: `Up to ${IMAGE_LIMITS.photos}, shown under "About". Your team, your installations.` },
  block: { title: "Block pictures", help: "Pictures for the proposal's blocks. They are added from the proposal customiser." },
};

/** One picture slot (or the photos): what is there, the way to add one, the way to take one out. */
function Pictures(props: {
  kind: ImageKind;
  images: BrandImage[];
  onChange: (images: BrandImage[]) => void;
  onProblem: (text: string) => void;
}) {
  const mine = props.images.filter((i) => i.kind === props.kind);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const full = props.kind === "photo" && mine.length >= IMAGE_LIMITS.photos;
  const add = async (file: File) => {
    setBusy(true);
    const res = await addBrandImage(props.kind, file);
    setBusy(false);
    if (input.current) input.current.value = "";
    if (res.ok) props.onChange(res.images);
    else props.onProblem(res.message);
  };
  const remove = async (id: string) => {
    const res = await removeBrandImage(id);
    if (res.ok) props.onChange(res.images);
    else props.onProblem(res.message);
  };
  return (
    <div>
      <p className="text-sm font-medium text-ink">{KIND_WORDS[props.kind].title}</p>
      <p className="mt-0.5 text-xs text-muted">{KIND_WORDS[props.kind].help}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-3">
        {mine.map((image) => (
          <div key={image.id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- the business's own picture, served by our own route at the size it was kept */}
            <img
              src={brandImageUrl(image.id)}
              alt=""
              className={clsx(
                "h-20 rounded-md border border-line bg-surface-2",
                props.kind === "logo" ? "w-auto max-w-44 object-contain p-2" : "w-28 object-cover",
              )}
            />
            <button
              type="button"
              onClick={() => void remove(image.id)}
              className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border border-line bg-surface text-muted hover:text-danger"
              aria-label={`Remove this ${props.kind === "photo" ? "photo" : props.kind}`}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          </div>
        ))}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          id={`brand-${props.kind}`}
          disabled={busy || full}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void add(file);
          }}
        />
        <label
          htmlFor={`brand-${props.kind}`}
          className={clsx(ui.quiet, "cursor-pointer", (busy || full) && "pointer-events-none text-muted")}
        >
          <Upload className="size-4" aria-hidden /> {busy ? "Uploading…" : mine.length && props.kind !== "photo" ? "Replace" : "Upload"}
        </label>
      </div>
    </div>
  );
}

/**
 * A business's branding for its proposals (/design/settings/brand): who it
 * is and how to reach it, its licences, its own words, its pictures, and the
 * template and colours its proposals use. Each field saves as it is left;
 * the swatch beside the colours shows how they will read together.
 */
export function BrandSettings({ part }: { part: "who" | "look" | "words" }) {
  const [brand, setBrand] = useState<BrandKit | null>(null);
  const [images, setImages] = useState<BrandImage[]>([]);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  useEffect(() => {
    let gone = false;
    void loadBrand().then((res) => {
      if (gone) return;
      if (!res.ok) return setStatus({ text: res.message, error: true });
      setBrand(res.brand);
      setImages(res.images);
    });
    return () => {
      gone = true;
    };
  }, []);

  const save = async (patch: Partial<BrandKit>) => {
    const res = await saveBrand(patch);
    if (!res.ok) return setStatus({ text: res.message, error: true });
    setBrand(res.brand);
    setStatus({ text: "Saved" });
  };
  if (!brand)
    return (
      <div className={ui.page}>
        <p className={clsx("text-sm", status?.error ? "text-danger" : "text-muted")}>{status?.text ?? "Loading…"}</p>
      </div>
    );

  /** A box that keeps what is typed and saves when it is left, if it changed. */
  const text = (
    key: "name" | "tagline" | "phone" | "email" | "website" | "address" | "abn",
    label: string,
    more?: { placeholder?: string; type?: string },
  ) => (
    <label className={ui.label}>
      {label}
      <input
        key={`${key}:${brand[key]}`}
        className={clsx(ui.input, "mt-1.5")}
        defaultValue={brand[key]}
        type={more?.type ?? "text"}
        placeholder={more?.placeholder}
        onBlur={(e) => e.target.value.trim() !== brand[key] && void save({ [key]: e.target.value })}
      />
    </label>
  );
  const long = (key: "about" | "extra" | "conditions", label: string, help: string, rows: number) => (
    <label className={ui.label}>
      {label}
      <span className="mt-0.5 block text-xs font-normal text-muted">{help}</span>
      <textarea
        key={`${key}:${brand[key].length}`}
        className={clsx(ui.input, "mt-1.5 py-2")}
        rows={rows}
        defaultValue={brand[key]}
        onBlur={(e) => e.target.value.trim() !== brand[key] && void save({ [key]: e.target.value })}
      />
    </label>
  );
  const list = (key: "licences" | "points", label: string, help: string) => (
    <label className={ui.label}>
      {label}
      <span className="mt-0.5 block text-xs font-normal text-muted">{help}</span>
      <textarea
        key={`${key}:${brand[key].join("|")}`}
        className={clsx(ui.input, "mt-1.5 py-2")}
        rows={key === "points" ? 5 : 4}
        defaultValue={brand[key].join("\n")}
        onBlur={(e) => {
          const lines = e.target.value
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean);
          if (lines.join("\n") !== brand[key].join("\n")) void save({ [key]: lines });
        }}
      />
    </label>
  );
  const section = clsx(ui.card, "space-y-4 p-5 sm:p-6");

  return (
    <div className={clsx(ui.page, "max-w-3xl space-y-6")}>
      <div>
        <p className={ui.eyebrow}>Settings</p>
        <h1 className="mt-2 text-[28px] leading-tight tracking-tight text-ink">
          {part === "who" ? "Company details" : part === "look" ? "Logo, theme, colours and fonts" : "About you and wording"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
          Your proposals go to your customers under your name, logo and colours. What you set here is used by the next proposal you publish;
          proposals already sent stay as they were sent.
        </p>
        {status && (
          <p className={clsx("mt-2 text-sm", status.error ? "text-danger" : "text-positive")} role="status">
            {status.text}
          </p>
        )}
      </div>

      <section hidden={part !== "who"} className={section} aria-labelledby="brand-who">
        <h2 id="brand-who" className="text-[17px] text-ink">
          Your business
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", "Trading name")}
          {text("tagline", "Tagline (optional)")}
          {text("phone", "Phone", { type: "tel" })}
          {text("email", "Email", { type: "email" })}
          {text("website", "Website", { placeholder: "example.com.au" })}
          {text("abn", "ABN", { placeholder: "11 digits" })}
        </div>
        {text("address", "Business address")}
        {list(
          "licences",
          "Licence and accreditation lines",
          "One a line, up to four, as you want them shown. For example your electrical licence number.",
        )}
      </section>

      <section hidden={part !== "look"} className={section} aria-labelledby="brand-look">
        <h2 id="brand-look" className="text-[17px] text-ink">
          Look
        </h2>
        <Pictures kind="logo" images={images} onChange={setImages} onProblem={(t) => setStatus({ text: t, error: true })} />
        <Pictures kind="cover" images={images} onChange={setImages} onProblem={(t) => setStatus({ text: t, error: true })} />
        <Pictures kind="photo" images={images} onChange={setImages} onProblem={(t) => setStatus({ text: t, error: true })} />
        <p className="text-xs text-muted">JPEG, PNG or WebP, up to 5 MB each. We keep a smaller copy of the picture only.</p>

        <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
          <label className={ui.label}>
            Type
            <select
              className={clsx(ui.input, "mt-1.5 appearance-auto")}
              value={brand.font}
              onChange={(e) => void save({ font: e.target.value as BrandKit["font"] })}
            >
              {FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}: {f.blurb} {f.pdf}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="sm:col-span-2">
            <legend className={ui.label}>Design</legend>
            <p className="mt-0.5 text-xs text-muted">
              The one your proposals start with. You can pick another for any proposal before you send it.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {TEMPLATES.map((t) => (
                <label
                  key={t.id}
                  className={clsx(
                    "cursor-pointer rounded-lg border p-2 text-left",
                    brand.template === t.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-line-strong",
                  )}
                >
                  <input
                    type="radio"
                    name="brand-template"
                    className="sr-only"
                    checked={brand.template === t.id}
                    onChange={() => void save({ template: t.id })}
                  />
                  <TemplateThumb template={t.id} theme={brand} />
                  <span className="mt-2 block text-sm font-medium text-ink">{t.name}</span>
                  <span className="block text-[11.5px] leading-snug text-muted">{t.blurb}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="sm:col-span-2">
            <legend className={ui.label}>Charts</legend>
            <p className="mt-0.5 text-xs text-muted">
              How the year&apos;s output is drawn. Live and Sun ring are RENUABL&apos;s own: the customer taps a month to read it, and the
              saving is drawn the same way.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {CHART_STYLES.map((c) => (
                <label
                  key={c.id}
                  className={clsx(
                    "cursor-pointer rounded-lg border p-2 text-left",
                    brand.chart === c.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-line-strong",
                  )}
                >
                  <input
                    type="radio"
                    name="brand-chart"
                    className="sr-only"
                    checked={brand.chart === c.id}
                    onChange={() => void save({ chart: c.id })}
                  />
                  <ChartThumb style={c.id} theme={brand} />
                  <span className="mt-2 block text-sm font-medium text-ink">{c.name}</span>
                  <span className="block text-[11.5px] leading-snug text-muted">{c.blurb}</span>
                </label>
              ))}
            </div>
            {(brand.chart === "live" || brand.chart === "ring") && (
              <div className="mt-4">
                <p className="text-xs font-medium text-ink">Chart colours</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {CHART_TONES.map((t) => {
                    const c = chartColours({ ...brand, chartTone: t.id });
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={brand.chartTone === t.id}
                        title={t.blurb}
                        onClick={() => void save({ chartTone: t.id })}
                        className={clsx(
                          "inline-flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-[13px]",
                          brand.chartTone === t.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-line-strong",
                        )}
                      >
                        <span
                          className="size-5 rounded-full"
                          style={{ background: `linear-gradient(to top, ${c.from}, ${c.to})` }}
                          aria-hidden
                        />
                        {t.name}
                      </button>
                    );
                  })}
                  {brand.chartTone === "own" &&
                    (["chartFrom", "chartTo"] as const).map((k) => (
                      <label key={k} className="inline-flex items-center gap-1.5 text-[12px] text-muted">
                        {k === "chartFrom" ? "Bottom" : "Top"}
                        <input
                          type="color"
                          className="h-8 w-10 cursor-pointer rounded-md border border-line bg-surface p-0.5"
                          defaultValue={brand[k]}
                          key={`${k}:${brand[k]}`}
                          onBlur={(e) => e.target.value !== brand[k] && void save({ [k]: e.target.value })}
                        />
                      </label>
                    ))}
                </div>
              </div>
            )}
          </fieldset>
          <label className={ui.label}>
            Page
            <select
              className={clsx(ui.input, "mt-1.5 appearance-auto")}
              value={brand.palette}
              onChange={(e) => void save({ palette: e.target.value as BrandKit["palette"] })}
            >
              {PALETTES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className={ui.label}>
            Your main colour
            <input
              type="color"
              className="mt-1.5 block h-10 w-full cursor-pointer rounded-md border border-line bg-surface p-1"
              defaultValue={brand.primary}
              key={`primary:${brand.primary}`}
              onBlur={(e) => e.target.value !== brand.primary && void save({ primary: e.target.value })}
            />
          </label>
          <label className={ui.label}>
            Your second colour
            <input
              type="color"
              className="mt-1.5 block h-10 w-full cursor-pointer rounded-md border border-line bg-surface p-1"
              defaultValue={brand.accent}
              key={`accent:${brand.accent}`}
              onBlur={(e) => e.target.value !== brand.accent && void save({ accent: e.target.value })}
            />
          </label>
          <label className={ui.label}>
            A price usually stands for
            <select
              className={clsx(ui.input, "mt-1.5 appearance-auto")}
              value={brand.validDays}
              onChange={(e) => void save({ validDays: Number(e.target.value) as BrandKit["validDays"] })}
            >
              {VALID_DAYS.map((d) => (
                <option key={d} value={d}>
                  {d} days
                </option>
              ))}
            </select>
          </label>
        </div>
        {/* How the colours read together, on the page chosen: the text on the main colour is picked for you so it can always be read. */}
        <div
          style={themeVars(brand) as React.CSSProperties}
          className="rounded-lg border border-line bg-canvas p-4"
          aria-label="How your colours look"
        >
          <div className="rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-ink">{brand.name}</div>
          <div className="mt-3 rounded-md border border-line bg-surface px-4 py-3">
            <p className="text-sm text-ink">Your system</p>
            <p className="text-xs text-muted">How text and cards look on this page.</p>
          </div>
        </div>
      </section>

      <section hidden={part !== "words"} className={section} aria-labelledby="brand-words">
        <h2 id="brand-words" className="text-[17px] text-ink">
          Your words
        </h2>
        {long("about", "About your business", "A few sentences, in your own words. Only say what you can stand behind.", 5)}
        {list("points", "Reasons to choose you", "One a line, up to five.")}
        {long(
          "extra",
          "Anything else to say under the price",
          "Shown under the price on every proposal: what happens next, what to expect.",
          5,
        )}
        <p className="text-xs text-muted">
          Payment terms, your workmanship warranty and your special conditions each have a page of their own in Settings.
        </p>
      </section>
    </div>
  );
}
