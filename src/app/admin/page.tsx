import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PartnerDecision } from "@/components/admin/partner-decision";
import { PriceUpload } from "@/components/admin/price-upload";
import { PageHeader, Panel } from "@/components/installer/bits";
import { Badge } from "@/components/ui/primitives";
import { formatAbn } from "@/lib/domain/partner";
import { formatCurrency, formatDate } from "@/lib/domain/format";
import { timeLeft } from "@/lib/domain/offers";
import { currentSession } from "@/lib/server/accounts";
import { dbConfigured } from "@/lib/server/db";
import { listAllJobs } from "@/lib/server/jobs-repo";
import { processOffersSoon } from "@/lib/server/offers-engine";
import { listPartners } from "@/lib/server/partners-repo";
import { listPriceUploads } from "@/lib/server/prices-repo";
import { allHealthAnswers } from "@/lib/server/home-health-repo";
import { listWhoopClaims } from "@/lib/server/whoop-repo";
import { WhoopActions } from "@/components/admin/healthy-actions";
import { interestSummary } from "@/lib/domain/home-health";
import { WHOOP_ENDS, WHOOP_OFFER } from "@/lib/domain/whoop-offer";
import { BriefSender } from "@/components/admin/brief-sender";
import { SCORE_LABELS, cleanBriefAnswers, scoreBrief } from "@/lib/domain/brief";
import { listBriefs } from "@/lib/server/briefs-repo";
import { noteUnfinishedBriefs } from "@/lib/server/brief-hubspot";
import { BUSINESS_KINDS, countByKind, kindLabel } from "@/lib/domain/design/business-kind";
import { listDesignBusinesses } from "@/lib/server/design-admin-repo";
import { solCostsThisMonth } from "@/lib/server/design-billing-repo";
import { todayInMarket } from "@/lib/domain/market";
import { listVoiceCalls } from "@/lib/server/voice-calls";
import { OUTCOME_WORDS, type CallOutcome } from "@/lib/domain/voice-agent";
import { ADD_ON_WORDS } from "@/lib/domain/design/add-ons";
import { addOnsAskedFor, addOnsOnForStaff } from "@/lib/server/design-addons";
import { AddOnActions, AttachNumber } from "@/components/admin/add-on-actions";
import { NotBilledSwitch } from "@/components/admin/not-billed";
import { MakePlanCode, StopPlanCode } from "@/components/admin/plan-codes";
import { stripeClient } from "@/lib/server/stripe";
import { listPlanCodes } from "@/lib/server/stripe-plan-codes";
import { SupportReply } from "@/components/admin/support-reply";
import { STAFF_STATE_WORDS, staffOrder } from "@/lib/domain/design/support";
import { staffTickets } from "@/lib/server/design-support";
import { BusinessLeadsBoard } from "@/components/admin/business-leads";
import { ProposalInsightsPanel } from "@/components/admin/proposal-insights";
import { platformInsights } from "@/lib/domain/design/proposal-insights";
import { platformVisits } from "@/lib/server/design-proposal-insights";
import { openLeads } from "@/lib/domain/design/business-leads";
import { listBusinessLeads } from "@/lib/server/business-leads-repo";

export const metadata = { title: "Partners and jobs" };

const PARTNER_TONE = { pending: "warning", approved: "positive", declined: "neutral", paused: "neutral" } as const;
const JOB_LABEL: Record<string, string> = {
  unassigned: "Waiting for a partner",
  offered: "Offered",
  accepted: "Accepted",
  scheduled: "Confirmed",
  "in-progress": "Installing",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default async function AdminPage() {
  await connection();
  if (!dbConfigured()) {
    return <PageHeader title="Staff" subtitle="Connect the database (DATABASE_URL) to manage partners and jobs." />;
  }
  const session = await currentSession();
  if (session?.role !== "staff") redirect("/login?as=partner&next=/admin");
  await processOffersSoon();
  // Briefs left partway for a few hours get their "not finished" note when staff look (and from the daily cron).
  await noteUnfinishedBriefs();
  const stripe = stripeClient();
  const [
    partners,
    jobs,
    uploads,
    claims,
    checks,
    briefs,
    businesses,
    voiceCalls,
    solCosts,
    addOnsAsked,
    addOnsOn,
    planCodes,
    salesLeads,
    proposalVisits,
    support,
  ] = await Promise.all([
    listPartners(),
    listAllJobs(),
    listPriceUploads(),
    listWhoopClaims(),
    allHealthAnswers(),
    listBriefs(),
    listDesignBusinesses(),
    listVoiceCalls().catch(() => []),
    solCostsThisMonth(todayInMarket()).catch(() => []),
    addOnsAskedFor().catch(() => []),
    addOnsOnForStaff().catch(() => []),
    stripe ? listPlanCodes(stripe).catch(() => null) : null,
    listBusinessLeads().catch(() => []),
    platformVisits().catch(() => []),
    staffTickets().catch(() => []),
  ]);
  const tickets = staffOrder(support);
  const toAnswer = tickets.filter((t) => t.state === "open").length;
  const kinds = countByKind(businesses);
  const tallies = interestSummary(checks);
  const held = claims.filter((c) => c.status !== "released").length;
  const names = new Map(partners.map((p) => [p.id, p.business_name]));
  const pending = partners.filter((p) => p.status === "pending").length;

  return (
    <>
      <PageHeader title="Partners and jobs" subtitle={`Signed in as ${session.email}`} />
      <p className="-mt-2 mb-2 text-[13px]">
        <Link href="/admin/analytics" className="font-medium underline underline-offset-4">
          Website analytics
        </Link>{" "}
        <span className="text-muted">: visitors, sources, what they press, demo requests and sign-ups on renuabl.com.au.</span>
      </p>
      <p className="-mt-2 mb-6 text-[13px] text-muted">
        Leads not reaching HubSpot?{" "}
        <a href="/api/admin/hubspot-test" target="_blank" rel="noreferrer" className="underline underline-offset-4">
          Test HubSpot
        </a>{" "}
        saves a note on RENUABL&apos;s own test contact and shows HubSpot&apos;s reply.
      </p>
      <Panel title={`RENUABL Business sales · ${openLeads(salesLeads)} open`}>
        <BusinessLeadsBoard leads={salesLeads} />
      </Panel>
      <Panel className="mt-6" title="Proposal insights · last 90 days, every business">
        <ProposalInsightsPanel data={platformInsights(proposalVisits)} />
      </Panel>
      <Panel className="mt-6" title="Send a brief">
        <BriefSender />
      </Panel>
      {briefs.length > 0 && (
        <Panel className="mt-6" title={`Briefs · ${briefs.length}`}>
          <ul className="divide-y divide-line">
            {briefs.map((b) => {
              const answers = cleanBriefAnswers(b.answers);
              const { score, flags } = scoreBrief({ answers, billRead: Boolean(b.summary?.billRead), booked: b.status === "booked" });
              return (
                <li key={b.key} className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-medium">{b.first_name}</span>
                    <Badge tone={b.status === "booked" ? "positive" : b.status === "started" ? "info" : "neutral"}>
                      {b.status === "booked" ? "Call booked" : b.status === "started" ? "Filling it in" : "Sent"}
                    </Badge>
                    <Badge tone={score === "hot" ? "positive" : score === "warm" ? "warning" : "neutral"}>{SCORE_LABELS[score]}</Badge>
                  </div>
                  <p className="mt-1 text-[13px] text-muted">
                    {b.mobile ?? "No mobile"} · {Object.keys(answers).length} answers · updated{" "}
                    {b.updated_on ? formatDate(b.updated_on, { day: "numeric", month: "short" }) : ""}
                    {b.call_label ? ` · call ${b.call_label}` : ""}
                  </p>
                  {b.summary && (
                    <p className="text-[13px] text-muted">
                      {[b.summary.home, b.summary.usage, b.summary.system, b.summary.price].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {b.status !== "sent" && flags.length > 0 && <p className="text-[12.5px] text-warning">{flags.join(". ")}</p>}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      {voiceCalls.length > 0 && (
        <Panel className="mt-6" title={`Phone assistant's calls · ${voiceCalls.length}`}>
          <ul className="divide-y divide-line">
            {voiceCalls.map((c) => (
              <li key={c.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-medium">{c.first_name || "New lead"}</span>
                  <Badge tone={c.status === "booked" ? "positive" : c.status === "calling" ? "info" : "neutral"}>
                    {c.status === "booked"
                      ? "Call booked"
                      : c.status === "calling"
                        ? "Calling"
                        : c.outcome
                          ? OUTCOME_WORDS[c.outcome]
                          : c.status === "stopped"
                            ? "Stopped"
                            : "Waiting"}
                  </Badge>
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  {c.mobile} · {c.attempts} {c.attempts === 1 ? "call" : "calls"}
                  {c.call_label ? ` · call ${c.call_label}` : ""}
                  {c.stop_reason ? ` · ${c.stop_reason}` : ""}
                </p>
                {c.events
                  .filter((e) => e.kind === "ended")
                  .map((e, i) => (
                    <details key={i} className="mt-1 text-[13px]">
                      <summary className="cursor-pointer text-muted">
                        Call {e.attempt}: {e.outcome ? OUTCOME_WORDS[e.outcome as CallOutcome] : e.ended_reason}
                        {e.summary ? `. ${e.summary}` : ""}
                      </summary>
                      {e.transcript && <p className="mt-1 whitespace-pre-wrap text-muted">{e.transcript}</p>}
                    </details>
                  ))}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Panel className="mt-6" title={`Partners${pending ? ` · ${pending} to review` : ""}`}>
        {partners.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">No applications yet. Partners apply at /partners.</p>
        ) : (
          <ul className="divide-y divide-line">
            {partners.map((p) => (
              <li key={p.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[16px] font-medium">{p.business_name}</span>
                    <Badge tone={PARTNER_TONE[p.status]}>{p.status}</Badge>
                    {p.priority > 0 && <Badge tone="info">Installer of choice</Badge>}
                  </div>
                  <p className="mt-1 text-[13px] text-muted">
                    {p.type === "retailer" ? "Retailer" : "Installer"} · {p.reference} · ABN {p.abn ? formatAbn(p.abn) : "?"} ·{" "}
                    {p.full_name}, {p.email}, {p.mobile}
                  </p>
                  <p className="text-[13px] text-muted">
                    Base {p.base?.suburb ?? "?"} {p.base?.postcode ?? ""} · within {p.radius_km} km · insured to{" "}
                    {p.insurance_expires ? formatDate(p.insurance_expires, { day: "numeric", month: "short", year: "numeric" }) : "?"}
                  </p>
                </div>
                <PartnerDecision id={p.id} status={p.status} priority={p.priority} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="mt-6" title={`Jobs · ${jobs.length}`}>
        {jobs.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">No reservations yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {jobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[14px]">
                <span className="min-w-0">
                  <span className="block font-medium">
                    {j.reference} · {j.customer.name} · {j.address.suburb}
                  </span>
                  <span className="block text-[13px] text-muted">
                    {j.packageName} · {formatCurrency(j.value)}
                    {j.installDate ? ` · installs ${formatDate(j.installDate, { day: "numeric", month: "short" })}` : ""}
                  </span>
                </span>
                <span className="text-right text-[13px]">
                  <Badge tone={j.status === "unassigned" ? "warning" : j.status === "offered" ? "info" : "positive"}>
                    {JOB_LABEL[j.status]}
                  </Badge>
                  <span className="mt-1 block text-muted">
                    {j.status === "offered" && j.offer?.partner_id
                      ? `${names.get(j.offer.partner_id) ?? "Partner"} · ${j.offer.expires_at ? timeLeft(j.offer.expires_at).label : ""}`
                      : j.partnerId
                        ? names.get(j.partnerId)
                        : "No partner in range yet"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="mt-6" title="Supplier prices">
        <PriceUpload />
        <div className="border-t border-line px-5 py-4">
          <p className="text-[14px] text-ink">Upload history</p>
          {uploads.length === 0 ? (
            <p className="mt-1 text-[13px] text-muted">No price lists uploaded yet. Prices come from the AWM Clayton August 2026 list.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {uploads.map((u) => (
                <li key={u.id} className="flex flex-wrap items-start justify-between gap-3 py-2.5 text-[13px]">
                  <span className="min-w-0">
                    <span className="block text-ink">
                      {u.supplier} · {u.filename}
                    </span>
                    <span className="block text-muted">
                      Uploaded{" "}
                      {new Date(u.uploadedAt).toLocaleString("en-AU", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Australia/Melbourne",
                      })}{" "}
                      by {u.uploadedBy} · {u.changes.length} changed, {u.unchanged} unchanged
                      {u.decidedAt && u.decidedBy
                        ? ` · ${u.status === "applied" ? "applied" : "discarded"} ${new Date(u.decidedAt).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short", timeZone: "Australia/Melbourne" })} by ${u.decidedBy}`
                        : ""}
                    </span>
                    {u.status === "applied" && u.changes.length > 0 && (
                      <details className="mt-1 text-muted">
                        <summary className="cursor-pointer">What changed</summary>
                        <ul className="mt-1 space-y-0.5">
                          {u.changes.map((c) => (
                            <li key={c.sku}>
                              {c.name}: ${c.oldCost} → ${c.newCost}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </span>
                  <Badge tone={u.status === "applied" ? "positive" : u.status === "pending" ? "warning" : "neutral"}>
                    {u.status === "pending" ? "not applied" : u.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>

      <Panel title={`Home Health answers · ${checks.length} ${checks.length === 1 ? "check" : "checks"}`}>
        <p className="px-5 pt-4 text-[13px] text-muted">
          Research only: we don&apos;t offer healthy home products yet. These tallies show which ones customers want most. Skipped questions
          aren&apos;t counted, and the allergies answer is never shown here.
        </p>
        {checks.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">No checks yet. They come from the Home Health check.</p>
        ) : (
          <ul className="divide-y divide-line">
            {tallies.map((t) => (
              <li key={t.id} className="px-5 py-3.5 text-[14px]">
                <p className="font-medium">{t.prompt}</p>
                <p className="text-[12.5px] text-muted">{t.answered} answered</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {t.counts.map((c) => (
                    <li key={c.label} className="rounded-full bg-surface-2 px-3 py-1 text-[13px] text-ink-2">
                      {c.label} · {c.count}
                      {t.answered ? ` (${Math.round((c.count / t.answered) * 100)}%)` : ""}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={`WHOOP ${WHOOP_OFFER.name.toLowerCase()} · ${held} of ${WHOOP_OFFER.cap} claimed`}>
        {claims.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">
            No claims yet. Each reservation with a battery claims one {WHOOP_ENDS ? `until the end of ${WHOOP_ENDS} or ` : ""}until all{" "}
            {WHOOP_OFFER.cap} are taken.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {claims.map((c) => (
              <li key={c.job_reference} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[14px]">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{c.job_reference}</span>
                    <Badge tone={c.status === "delivered" ? "positive" : c.status === "released" ? "neutral" : "info"}>{c.status}</Badge>
                  </span>
                  <span className="block text-[13px] text-muted">
                    {c.name ?? "Unknown"}
                    {c.install_date
                      ? ` · installs ${formatDate(c.install_date, { weekday: "short", day: "numeric", month: "short" })}`
                      : ""}
                  </span>
                </span>
                <WhoopActions reference={c.job_reference} status={c.status} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* What Sol really cost this month against the credits his answers took (ai-costs.ts), to check the allowance and packs. */}
      <Panel className="mt-6" title="Sol's running cost this month">
        {solCosts.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">No answers costed yet this month.</p>
        ) : (
          <ul className="divide-y divide-line">
            {solCosts.map((c) => (
              <li key={c.tier} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3 text-[14px]">
                <span className="font-medium text-ink">
                  {c.tier === "deep" ? "Deep answers (Opus)" : c.tier === "quick" ? "Quick answers (Sonnet)" : c.tier}
                </span>
                <span className="tabular-nums text-ink-2">
                  {c.answers} answers · {c.credits} credits · US${c.usd.toFixed(2)} · US$
                  {(c.answers ? c.usd / c.answers : 0).toFixed(3)} an answer · US${(c.credits ? c.usd / c.credits : 0).toFixed(3)} a credit
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="px-5 pb-4 text-[12px] text-muted">
          At list prices. Packs sell a credit for about US$0.09 or more: keep what a credit costs well under that.
        </p>
      </Panel>

      {/* Support tickets businesses raise to RENUABL (domain/design/support.ts): what needs a reply first. */}
      <Panel className="mt-6" title={`Support tickets · ${toAnswer} to answer`}>
        <span id="support" />
        {tickets.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">No business has raised a ticket.</p>
        ) : (
          <ul className="divide-y divide-line">
            {tickets.map((t) => (
              <li key={t.id} className="px-5 py-4">
                <details open={t.state === "open"}>
                  <summary className="cursor-pointer list-none">
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge tone={t.state === "open" ? "warning" : t.state === "resolved" ? "positive" : "neutral"}>
                        {STAFF_STATE_WORDS[t.state]}
                      </Badge>
                      {t.urgent && t.state !== "resolved" && <Badge tone="warning">Urgent</Badge>}
                      <span className="text-[15px] font-medium">{t.subject}</span>
                    </span>
                    <span className="mt-1 block text-[13px] text-muted">
                      {t.ref} · {t.business} ({t.kind}) · {t.by} · {t.area} · {t.messages.length}{" "}
                      {t.messages.length === 1 ? "message" : "messages"}
                    </span>
                  </summary>
                  <ol className="mt-3 space-y-2">
                    {t.messages.map((m) => (
                      <li key={m.id} className={m.side === "renuabl" ? "border-l-2 border-line pl-3" : "border-l-2 border-ink pl-3"}>
                        <p className="text-[12px] text-muted">
                          {m.side === "renuabl" ? `RENUABL · ${m.by}` : m.by} ·{" "}
                          {new Date(m.at).toLocaleString("en-AU", {
                            day: "numeric",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit",
                            timeZone: "Australia/Melbourne",
                          })}
                        </p>
                        <p className="whitespace-pre-line text-[14px]">{m.text}</p>
                        {m.pictures.length > 0 && (
                          <p className="mt-1.5 flex flex-wrap gap-2">
                            {m.pictures.map((p, i) => (
                              <a key={p} href={`/api/admin/support/pictures/${p}`} target="_blank" rel="noreferrer">
                                {/* eslint-disable-next-line @next/next/no-img-element -- a picture sent with the ticket, staff only */}
                                <img
                                  src={`/api/admin/support/pictures/${p}`}
                                  alt={`Picture ${i + 1} with this message`}
                                  loading="lazy"
                                  className="h-32 max-w-64 rounded-md border border-line object-cover"
                                />
                              </a>
                            ))}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                  <SupportReply id={t.id} resolved={t.state === "resolved"} />
                </details>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* The design tool's own customers (solar businesses) by kind: read only, for staff. Not installation partners. */}
      <Panel className="mt-6" title={`Design tool businesses · ${businesses.length}`}>
        <p className="px-5 pt-3 text-[13px] text-muted">
          {BUSINESS_KINDS.map((k) => `${kinds[k.kind]} ${k.label.toLowerCase()}${kinds[k.kind] === 1 ? "" : "s"}`).join(" · ")}
        </p>
        {businesses.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">No business has signed up to the design tool yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {businesses.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[14px]">
                <span className="min-w-0">
                  <span className="font-medium">{b.name}</span>
                  <span className="block text-[13px] text-muted">
                    Joined {formatDate(b.createdAt, { day: "numeric", month: "short", year: "numeric" })} · {b.members}{" "}
                    {b.members === 1 ? "person" : "people"}
                    {b.owner ? ` · ${b.owner}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {b.notBilled && <Badge tone="positive">Not billed</Badge>}
                  <Badge tone={b.kind === "retailer" ? "info" : "neutral"}>{kindLabel(b.kind)}</Badge>
                  {b.kind === "retailer" && <NotBilledSwitch businessId={b.id} name={b.name} notBilled={b.notBilled} />}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* Codes for the plan (domain/design/plan-codes.ts): a month or more free, or free for good, typed at sign-up. */}
      <Panel className="mt-6" title={`Plan codes · ${planCodes?.length ?? 0}`}>
        <p className="px-5 pt-3 text-[13px] text-muted">
          A business types the code when it signs up and Stripe takes the plan off its bills for that long. Free for good asks for no card.
          A code takes the place of the usual first month; stopping one leaves those who used it as they are.
        </p>
        {stripe ? <MakePlanCode /> : <p className="px-5 py-4 text-[14px] text-muted">Stripe isn&rsquo;t set up here.</p>}
        {planCodes && planCodes.length > 0 && (
          <ul className="divide-y divide-line border-t border-line">
            {planCodes.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[14px]">
                <span className="min-w-0">
                  <span className="font-mono font-medium">{c.code}</span> · {c.words}
                  <span className="block text-[13px] text-muted">
                    Used {c.used}
                    {c.uses ? ` of ${c.uses}` : ""} {c.used === 1 ? "time" : "times"}
                    {c.by ? ` · made by ${c.by}` : ""}
                  </span>
                </span>
                <StopPlanCode id={c.id} code={c.code} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* Add-ons (domain/design/add-ons.ts): asked for while unpriced, switched on here once the price is agreed. */}
      <Panel className="mt-6" title={`Add-ons · ${addOnsAsked.length} asked for`}>
        {addOnsAsked.length === 0 && addOnsOn.length === 0 ? (
          <p className="px-5 py-4 text-[14px] text-muted">No business has asked for or has an add-on yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {addOnsAsked.map((a) => (
              <li key={`${a.businessId}-${a.key}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[14px]">
                <span className="min-w-0">
                  <span className="font-medium text-ink">{a.business}</span> asked for {ADD_ON_WORDS[a.key].name}
                  <span className="block text-[13px] text-muted">
                    {a.by ?? "Someone"} · {formatDate(a.at.slice(0, 10))}. Agree the price, then switch it on.
                  </span>
                </span>
                <AddOnActions businessId={a.businessId} addOn={a.key} on={false} />
              </li>
            ))}
            {addOnsOn.map((a) => (
              <li key={`on-${a.businessId}-${a.key}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-[14px]">
                <span className="min-w-0">
                  <span className="font-medium text-ink">{a.business}</span> · {ADD_ON_WORDS[a.key].name} on
                  {a.charged ? " (charged through Stripe)" : " (switched on by staff)"}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {a.key === "voice" && <AttachNumber businessId={a.businessId} />}
                  <AddOnActions businessId={a.businessId} addOn={a.key} on />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
