"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowRight, Check, Menu, MessagesSquare, PencilRuler, ReceiptText, X } from "lucide-react";
import { BrandEyebrow, Sunrise } from "./business-brand";
import { LivingHero } from "./living-hero";
import { BrainSlide } from "./brain-slide";
import { LiveSun } from "./live-sun";
import { DesignerSlide } from "./designer-slide";
import { InterfaceSlide } from "./interface-slide";
import { DemoRequestButton } from "./demo-request";
import { VoiceSlide } from "./voice-slide";
import { Wordmark } from "@/components/ui/primitives";
import { ENTERPRISE_FROM, TOKEN_PACKS, packWords } from "@/lib/domain/design/plans";
import { CLOSING, FAQ, LOGO_LINE, PRICING, SALES_HERO, STICKY, WHAT_IS } from "@/lib/domain/design/sales-page";
import { askSales } from "@/lib/services/billing";
import { trackEvent } from "@/lib/services/site-analytics";
import { Reveal } from "./front-hero";

/**
 * The sign-up page for solar businesses (`/design` signed out; copy in `domain/design/sales-page.ts`, prices in
 * `plans.ts`). It sells: one deal from enquiry to service shown on real screens (made-up
 * example data) and the product drawn at work, Sol, everything else in the box, what's coming, and the pricing. Starting
 * the plan is an email here, then Stripe's own secure page for the card, then straight back.
 */
export function SalesPage({ notice, signedIn = false }: { notice?: string | null; signedIn?: boolean }) {
  return (
    <div className="sales-snap theme-studio min-h-dvh bg-canvas text-ink">
      <Header signedIn={signedIn} />
      {notice && <p className="mx-auto max-w-3xl px-5 pt-4 text-center text-sm text-danger">{notice}</p>}
      {/* Stripped down (1 Dec 2026, Martin, after customer feedback: AI selling read as daunting and the page was a lot):
          the hero, AI-assisted design, the voice assistant as admin help, the rest of the business in one fold, then
          pricing, questions and the close. The launch, the sales force, how it sells and Ask anything are off the page
          (their slides are kept). Don't add folds back without asking. */}
      <LivingHero />
      <WhatIs />
      <BrainSlide />
      <DesignerSlide />
      <VoiceSlide signedIn={signedIn} />
      <InterfaceSlide />
      <Pricing />
      <Faq />
      <Closing />
      <StickySignUp />
      <footer className="snap-end border-t border-line px-5 py-10 text-center text-xs text-muted">
        <p>RENUABL · Reburthed Pty Ltd · ABN 96 662 374 905</p>
        <p className="mt-2 space-x-4">
          <Link href="/design/terms" className="hover:text-ink">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/design/sign-in" className="hover:text-ink">
            Sign in
          </Link>
        </p>
      </footer>
    </div>
  );
}

/**
 * What RENUABL is (1 Dec 2026, Martin, from HubSpot's "What is HubSpot?"): a heading, one plain paragraph, what it covers
 * and a quiet Powered by AI chip. Copy in `WHAT_IS`.
 */
function WhatIs() {
  return (
    <section id="what" aria-labelledby="what-head" className="snap-start px-5 pb-14 pt-4 lg:px-8 lg:pb-20 lg:pt-6">
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="what-head" className="text-[clamp(26px,2.6vw,36px)] font-semibold leading-tight tracking-[-0.03em]">
          {WHAT_IS.headline}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-[clamp(16px,1.2vw,18px)] leading-relaxed text-ink-2">{WHAT_IS.body}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-[13px] font-medium ring-1 ring-line">
            <span aria-hidden className="text-sun-line">
              ✦
            </span>
            {WHAT_IS.chip}
          </span>
        </div>
        {/* The three things the brain does for them, one a line (2 Dec 2026, Martin). */}
        <ul className="mx-auto mt-8 grid max-w-xl gap-3 text-left">
          {WHAT_IS.points.map((p, i) => {
            const Icon = WHAT_ICONS[i];
            return (
              <li key={p} className="flex items-center gap-3.5 rounded-2xl bg-surface px-4 py-3.5 ring-1 ring-line">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sun-line">
                  <Icon className="size-5" />
                </span>
                <span className="text-[clamp(16px,1.3vw,19px)] font-semibold leading-snug tracking-[-0.015em]">{p}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const WHAT_ICONS = [MessagesSquare, PencilRuler, ReceiptText] as const;

const TEAM_ORDER = ["designer", "sol", "voice", "marketing", "payments"] as const;

/** The page's sections, behind the top bar's menu (17 Nov 2026, Martin: the titles across the bar go into a menu). */
const PAGE_LINKS = [
  { href: "#start", label: "Overview" },
  { href: "#what", label: "What is RENUABL?" },
  { href: "#brain", label: "A brain and a voice" },
  { href: "#designer", label: "AI-assisted design" },
  { href: "#voice", label: "Voice assistant" },
  { href: "#interface", label: "The interface" },
  { href: "#pricing", label: "Pricing" },
  { href: "/sol", label: "Setting up Sol" },
] as const;

/**
 * The top bar (30 Nov 2026, Martin, from Harvey's: "On first fold landing I want the Renuabl logo on its own on the left
 * and the menu on the right… remove the delineation line… an opaque effect upon scroll"). The wordmark alone on the left
 * and the menu on the right; Sign in and Get started (and Book a demo from sm) come in beside the menu only once the
 * first screen has scrolled away (`pastFold`). No line under it: it is clear at the top and turns frosted once the page
 * moves (`scrolled`).
 */
function Header({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pastFold, setPastFold] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  useEffect(() => {
    const read = () => {
      setScrolled(window.scrollY > 4);
      setPastFold(window.scrollY > window.innerHeight * 0.85);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);
  return (
    <header
      className={clsx(
        "sticky top-0 z-40 transition-[background-color,backdrop-filter,box-shadow] duration-300 sm:pb-2",
        scrolled ? "bg-canvas/75 shadow-[0_10px_30px_-24px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150" : "bg-transparent",
      )}
    >
      {/* RENUABL Business: the network's side for retailers and installers (the front page since 19 Nov 2026; the homeowner homepage is kept at /homeowners). */}
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-5 lg:px-8">
        <Link href="/" aria-label="RENUABL Business" className="shrink-0">
          {/* The line under the logo (27 Nov 2026, Martin): from sm up, under the wordmark. */}
          <span className="relative flex flex-col items-start">
            <Wordmark className="leading-none" />
            <span className="absolute left-0 top-full mt-3.5 hidden whitespace-nowrap text-[9.5px] font-medium uppercase leading-none tracking-[0.2em] text-muted sm:block">
              {LOGO_LINE}
            </span>
          </span>
        </Link>
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          {/* Sign in (or Open RENUABL), Book a demo and Get started: only once the first screen has gone, since the hero
              carries Get started and Book a demo itself. */}
          <div
            aria-hidden={!pastFold}
            className={clsx(
              "flex items-center gap-1.5 transition-[opacity,transform] duration-300 sm:gap-2",
              pastFold ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0",
            )}
          >
            <Link
              href={signedIn ? "/design" : "/design/sign-in"}
              tabIndex={pastFold ? undefined : -1}
              className="inline-flex h-8 items-center whitespace-nowrap rounded-full px-3 text-[12px] font-semibold text-ink ring-1 ring-line-strong hover:bg-surface sm:h-9 sm:px-4 sm:text-[13px]"
            >
              {signedIn ? "Open RENUABL" : "Sign in"}
            </Link>
            {!signedIn && (
              <span className="hidden sm:inline-flex">
                <DemoRequestButton look="bar" />
              </span>
            )}
            {!signedIn && (
              <Link
                href="/get-started"
                tabIndex={pastFold ? undefined : -1}
                className="inline-flex h-8 items-center whitespace-nowrap rounded-full bg-sun-line px-3 text-[12px] font-semibold text-white hover:brightness-105 sm:h-9 sm:px-4 sm:text-[13px]"
              >
                {SALES_HERO.cta}
              </Link>
            )}
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="page-menu"
              aria-label={open ? "Close the menu" : "Open the menu"}
              className="grid size-10 place-items-center rounded-full text-ink hover:bg-surface-2"
            >
              {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
            {open && (
              <>
                <button
                  type="button"
                  aria-hidden
                  tabIndex={-1}
                  className="fixed inset-0 z-0 cursor-default"
                  onClick={() => setOpen(false)}
                />
                <nav id="page-menu" className="absolute right-0 top-12 z-10 w-60 rounded-2xl bg-surface p-2 shadow-lift ring-1 ring-line">
                  {PAGE_LINKS.map((l) => (
                    <a
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-[15px] text-ink-2 hover:bg-surface-2 hover:text-ink"
                    >
                      {l.label}
                    </a>
                  ))}
                  <div className="my-1.5 h-px bg-line" />
                  <Link
                    href={signedIn ? "/design" : "/design/sign-in"}
                    className="block rounded-xl px-3 py-2.5 text-[15px] text-ink-2 hover:bg-surface-2 hover:text-ink"
                  >
                    {signedIn ? "Open RENUABL" : "Sign in"}
                  </Link>
                  {!signedIn && (
                    <Link
                      href="/get-started"
                      onClick={() => setOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-[15px] font-semibold text-sun-line hover:bg-surface-2"
                    >
                      {SALES_HERO.cta}
                    </Link>
                  )}
                </nav>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/** "Get started": every one on the page goes to /get-started, which makes the account first (30 Nov 2026, Martin). */
function SignUpLink({ dark = false }: { dark?: boolean }) {
  return (
    <Link
      href="/get-started"
      className={clsx(
        "inline-flex h-12 items-center gap-2 rounded-full px-7 text-[16px] font-semibold hover:brightness-105",
        dark ? "bg-white text-ink" : "bg-sun-line text-white shadow-lift",
      )}
    >
      {SALES_HERO.cta}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

/**
 * The three things RENUABL is known by, a band each under the hero (3 Nov 2026, Martin: the designer, Sol and the
 * Marketplace are huge features and must feel it): the design tool with AI over it, Sol, and the Marketplace.
 */

/**
 * A sign-up that follows the reader down the page (3 Nov 2026, Martin: there are a lot of slides, so every one is a
 * chance to sign up): once the hero's box has scrolled away, a bar at the foot of the screen with the email box and
 * Get started; it goes again over the closing box (and on a phone over the assisted designer), and can be put away for
 * the visit. It goes over the Voice AI slide too.
 */
function StickySignUp() {
  const [show, setShow] = useState(false);
  const [closed, setClosed] = useState(false);
  const [read, setRead] = useState(0);
  useEffect(() => {
    const hero = document.getElementById("start");
    const pricing = document.getElementById("pricing");
    const closing = document.getElementById("closing");
    // On a phone it also goes over the assisted designer, whose picture it would cover (19 Nov 2026, Martin).
    const designer = window.matchMedia("(max-width: 639px)").matches ? document.getElementById("designer") : null;
    // And over the Voice AI slide, whose call box it covered on a phone (30 Nov 2026, Martin).
    const voice = document.getElementById("voice");
    if (!hero || !("IntersectionObserver" in window)) return;
    const on = new Map<Element, boolean>([[hero, true]]);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) on.set(e.target, e.isIntersecting);
      setShow(![...on.values()].some(Boolean));
    });
    for (const el of [hero, pricing, closing, designer, voice]) if (el) io.observe(el);
    // How far down the page they are, drawn as a fine line along the bar's foot.
    let frame = 0;
    const scrolled = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setRead(max > 0 ? Math.min(1, window.scrollY / max) : 0);
      });
    };
    scrolled();
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scrolled);
    };
  }, []);
  if (closed) return null;
  return (
    <div
      className={clsx(
        "fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 transition-all duration-500 ease-out sm:pb-6",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0",
      )}
      aria-hidden={!show}
    >
      {/* A glass dock (18 Nov 2026, Martin: the flat grey bar was "lack luster"): dark glass over the page, Sol's live
          sun at its start, the line and the first month's offer, a round Sign up, and how far down the page you are as
          a fine orange line along its foot. */}
      <div className="relative flex w-full max-w-[36rem] items-center gap-3 rounded-full bg-[#0b0b0c]/80 py-2 pl-3.5 pr-2 text-white shadow-[0_24px_60px_-18px_rgba(11,11,12,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-white/10 backdrop-blur-xl backdrop-saturate-150">
        <span className="relative grid size-9 shrink-0 place-items-center" aria-hidden>
          <span className="absolute -inset-1/2">
            <LiveSun live={show} />
          </span>
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">
            <span className="sm:hidden">{STICKY.lineShort}</span>
            <span className="max-sm:hidden">{STICKY.line}</span>
          </span>
          <span className="block truncate text-[12.5px] text-white/55">
            <span className="sm:hidden">{STICKY.offerShort}</span>
            <span className="max-sm:hidden">{STICKY.offer}</span>
          </span>
        </span>
        <Link
          href="/get-started"
          tabIndex={show ? 0 : -1}
          className="group inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-sun-line pl-5 pr-4 text-[15px] font-semibold text-white shadow-[0_8px_24px_-8px_rgba(255,90,31,0.8)] transition hover:brightness-110"
        >
          {SALES_HERO.cta}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <button
          type="button"
          onClick={() => setClosed(true)}
          tabIndex={show ? 0 : -1}
          className="hidden size-8 shrink-0 place-items-center rounded-full text-white/45 hover:bg-white/10 hover:text-white sm:grid"
          aria-label={STICKY.close}
        >
          <X className="size-4" aria-hidden />
        </button>
        <span aria-hidden className="absolute inset-x-6 bottom-0 h-px bg-white/[0.06]">
          <span className="block h-full origin-left bg-sun-line" style={{ transform: `scaleX(${read})` }} />
        </span>
      </div>
    </div>
  );
}

/**
 * The pricing, as a software pricing page (3 Nov 2026, Martin): Monthly and the 12-month plan side by side with
 * Enterprise, nothing crossed out. Each plan's Get started goes to /get-started, which makes the account first; the
 * 12-month plan is then chosen in Billing (it can't be bought at sign-up). Figures from `plans.ts` through `PRICING`.
 */
function Pricing() {
  return (
    <section id="pricing" className="snap-start scroll-mt-16 px-5 py-20 lg:px-8 lg:py-12" aria-labelledby="pricing-title">
      <Reveal className="mx-auto w-full max-w-7xl">
        <div className="text-center">
          <BrandEyebrow>{PRICING.eyebrow}</BrandEyebrow>
          <h2 id="pricing-title" className="mt-4 text-[clamp(32px,3.6vw,48px)] font-semibold leading-[1] tracking-[-0.035em]">
            {PRICING.headline}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[16px] text-ink-2">{PRICING.sub}</p>
        </div>

        {/*
          Three even cards, as xAI prices Grok Bot (16 Nov 2026, Martin: "i love the way they make the $30 pricing look so
          cheap"): the price large, one button, then what it includes, each plan building on the one before.
        */}
        {/* Smaller, so the heading and the three cards are seen in one screen (18 Nov 2026, Martin), and in colour: the
            12-month plan dark with the sun's glow and what it saves, the ticks and its button in the signal orange. */}
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {PRICING.plans.map((p) => (
            <PlanCard
              key={p.key}
              name={p.name}
              price={p.price}
              per={PRICING.perShort}
              note={p.note}
              listHead={p.listHead}
              list={"list" in p ? p.list : PRICING.includes}
              featured={p.featured}
              badge={"badge" in p ? p.badge : undefined}
            >
              {
                <Link
                  href="/get-started"
                  className={clsx(
                    "inline-flex items-center justify-center",
                    "h-11 w-full rounded-full text-[15px] font-semibold text-white hover:brightness-110",
                    p.featured ? "bg-sun-line shadow-[0_10px_30px_-10px_rgba(255,90,31,0.7)]" : "bg-primary",
                  )}
                >
                  {SALES_HERO.cta}
                </Link>
              }
            </PlanCard>
          ))}
          <Enterprise />
        </div>

        <p className="mt-4 text-center text-[13px] text-ink-2">{PRICING.firstMonth}</p>

        {/* Then the team, each priced on its own (21 Nov 2026, Martin): the two AI cards large across the top, the voice
            team dark with the sun's glow, then the designer, marketing and checkout. */}
        <div className="mt-20 text-center">
          <p className="text-[clamp(26px,2.8vw,36px)] font-semibold leading-[1.05] tracking-[-0.03em]">{PRICING.addOnsTitle}</p>
          <p className="mx-auto mt-3 max-w-2xl text-[15px] text-ink-2">{PRICING.addOnsSub}</p>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-6">
          {/* The designer and Sol lead (1 Dec 2026, Martin: the page leads on AI-assisted design); the voice assistant after. */}
          {TEAM_ORDER.map((key) => PRICING.team.find((t) => t.key === key))
            .filter((t): t is (typeof PRICING.team)[number] => Boolean(t))
            .map((t, i) => (
              <TeamCard key={t.key} card={t} wide={i < 2} dark={t.key === "designer"} />
            ))}
        </div>
        <p className="mt-5 flex flex-wrap justify-center gap-2 text-[12px] text-ink-2">
          <span className="py-1">Designer credit packs:</span>
          {TOKEN_PACKS.map((p) => (
            <span key={p} className="rounded-full bg-surface px-3 py-1 tabular-nums ring-1 ring-line">
              {packWords(p)}
            </span>
          ))}
        </p>
        <p className="mx-auto mt-6 max-w-2xl text-center text-[13px] leading-relaxed text-muted">{PRICING.start}</p>
      </Reveal>
    </section>
  );
}

function Enterprise() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", business: "", email: "", mobile: "", users: String(ENTERPRISE_FROM), note: "" });
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const a = await askSales(form);
    if (a.ok) trackEvent("enterprise-sent");
    setBusy(false);
    setState({ ok: a.ok, message: a.message ?? "" });
  };
  const input = "block h-11 w-full rounded-xl border border-line bg-surface px-3 text-[16px] outline-none focus:border-ink-2";
  return (
    <PlanCard
      name={PRICING.enterprise.title}
      price={PRICING.enterprise.price}
      note={`${PRICING.enterprise.lead}. ${PRICING.enterprise.note}`}
      listHead={PRICING.enterprise.listHead}
      list={PRICING.enterprise.list}
    >
      {state?.ok ? (
        <p className="text-[15px] text-positive">{state.message}</p>
      ) : open ? (
        <form onSubmit={(e) => void go(e)} className="space-y-2.5 text-ink">
          <input className={input} placeholder="Your name" required value={form.name} onChange={set("name")} />
          <input className={input} placeholder="Business" required value={form.business} onChange={set("business")} />
          <input className={input} placeholder="Work email" type="email" required value={form.email} onChange={set("email")} />
          <input className={input} placeholder="Mobile" type="tel" value={form.mobile} onChange={set("mobile")} />
          <label className="block text-[13px] text-ink-2">
            How many users?
            <input className={clsx(input, "mt-1")} type="number" min={1} value={form.users} onChange={set("users")} />
          </label>
          <textarea
            className={clsx(input, "h-20 py-2")}
            placeholder="Anything we should know (optional)"
            value={form.note}
            onChange={set("note")}
          />
          <button disabled={busy} className="h-11 w-full rounded-full bg-primary text-[15px] font-medium text-white hover:brightness-110">
            {busy ? "Sending…" : PRICING.enterprise.cta}
          </button>
          {state && !state.ok && <p className="text-sm text-danger">{state.message}</p>}
        </form>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="h-11 w-full rounded-full bg-surface text-[15px] font-semibold text-ink ring-1 ring-line-strong hover:bg-canvas"
        >
          {PRICING.enterprise.cta}
        </button>
      )}
    </PlanCard>
  );
}

/** One plan, as xAI sets theirs out: its name, the price large with what it's per, a line, the button, what it includes.
 * The featured plan is dark with the sun's glow behind its price and what it saves in a pill. */
function PlanCard({
  name,
  price,
  per,
  note,
  listHead,
  list,
  featured = false,
  badge,
  children,
}: {
  name: string;
  price: string;
  per?: string;
  note: string;
  listHead: string;
  list: readonly string[];
  featured?: boolean;
  badge?: string;
  children: React.ReactNode;
}) {
  const quiet = featured ? "text-white/65" : "text-ink-2";
  return (
    <div
      className={clsx(
        "relative isolate flex flex-col overflow-hidden rounded-[28px] p-6 sm:p-7",
        featured ? "bg-[#0b0b0c] text-white shadow-[0_30px_70px_-30px_rgba(255,90,31,0.45)]" : "bg-surface ring-1 ring-line",
      )}
    >
      {featured && (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 -z-10 size-72 rounded-full bg-[radial-gradient(circle,rgba(255,110,40,0.55)_0%,rgba(255,90,31,0.18)_40%,transparent_70%)]"
        />
      )}
      <div className="flex h-7 items-center justify-between gap-3">
        <p className={clsx("text-[14px] font-medium", quiet)}>{name}</p>
        {badge && (
          <span className="rounded-full bg-sun-line/15 px-2.5 py-1 text-[12px] font-semibold text-sun-line ring-1 ring-sun-line/40">
            {badge}
          </span>
        )}
      </div>
      <p className="mt-4 flex items-baseline gap-2">
        <span
          className={clsx(
            "text-[clamp(36px,3.2vw,48px)] font-semibold leading-none tracking-[-0.04em]",
            price.startsWith("$") && "tabular-nums",
          )}
        >
          {price}
        </span>
        {per && <span className={clsx("text-[14px]", quiet)}>{per}</span>}
      </p>
      <p className={clsx("mt-2 min-h-[2.9em] text-[14px] leading-[1.45]", quiet)}>{note}</p>
      <div className="mt-4">{children}</div>
      <p className="mt-6 text-[14px] font-semibold">{listHead}</p>
      <ul className="mt-3 space-y-2">
        {list.map((l) => (
          <li key={l} className={clsx("flex gap-2.5 text-[14px] leading-snug", quiet)}>
            <Check className="mt-0.5 size-4 shrink-0 text-sun-line" aria-hidden />
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One member of the team you can add: what it is, its price and how it's charged, what it does. */
function TeamCard({ card, wide, dark }: { card: (typeof PRICING.team)[number]; wide: boolean; dark: boolean }) {
  const quiet = dark ? "text-white/65" : "text-ink-2";
  return (
    <div
      className={clsx(
        "relative isolate flex flex-col overflow-hidden rounded-[28px] p-6 sm:p-7",
        wide ? "lg:col-span-3" : "lg:col-span-2",
        dark ? "bg-[#0b0b0c] text-white shadow-[0_30px_70px_-30px_rgba(255,90,31,0.45)]" : "bg-surface ring-1 ring-line",
      )}
    >
      {dark && (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 -z-10 size-72 rounded-full bg-[radial-gradient(circle,rgba(255,110,40,0.5)_0%,rgba(255,90,31,0.16)_40%,transparent_70%)]"
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={clsx("text-[13px] font-medium uppercase tracking-[0.08em]", quiet)}>{card.label}</p>
        <span className="rounded-full bg-sun-line/12 px-2.5 py-1 text-[12px] font-semibold text-sun-line ring-1 ring-sun-line/35">
          {card.how}
        </span>
      </div>
      <h3 className={clsx("mt-3 font-semibold leading-[1.05] tracking-[-0.03em]", wide ? "text-[clamp(26px,2.4vw,32px)]" : "text-[22px]")}>
        {card.title}
      </h3>
      <p className="mt-4 flex items-baseline gap-2">
        <span className="text-[clamp(30px,2.6vw,40px)] font-semibold leading-none tracking-[-0.04em] tabular-nums">{card.price}</span>
        <span className={clsx("text-[14px]", quiet)}>{card.per}</span>
      </p>
      <p className={clsx("mt-3 text-[14px] leading-[1.5]", quiet)}>{card.body}</p>
      <ul className={clsx("mt-5 grid gap-2", wide && "sm:grid-cols-2")}>
        {card.list.map((l) => (
          <li key={l} className={clsx("flex gap-2.5 text-[14px] leading-snug", quiet)}>
            <Check className="mt-0.5 size-4 shrink-0 text-sun-line" aria-hidden />
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Faq() {
  return (
    <section className="snap-start scroll-mt-20 px-5 pb-24 lg:px-8 lg:pb-32" aria-labelledby="faq">
      <Reveal className="mx-auto w-full max-w-3xl">
        <h2 id="faq" className="text-[clamp(26px,3.4vw,40px)] font-semibold tracking-[-0.03em]">
          Questions
        </h2>
        <div className="mt-8 divide-y divide-line rounded-2xl bg-surface ring-1 ring-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-6 py-5">
              <summary className="cursor-pointer list-none text-[16px] font-medium marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span className="text-muted transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

function Closing() {
  return (
    <section
      className="relative isolate snap-start overflow-hidden bg-[#0b0b0d] px-5 pb-40 pt-28 text-white lg:px-8 lg:pb-56 lg:pt-36"
      aria-labelledby="closing"
    >
      <Sunrise size="small" />
      <Reveal className="mx-auto w-full max-w-3xl text-center">
        <h2 id="closing" className="text-[clamp(40px,6.5vw,84px)] font-semibold leading-[0.98] tracking-[-0.04em]">
          {CLOSING.headline}
        </h2>
        <p className="mt-6 text-[18px] text-white/70">{CLOSING.sub}</p>
        <div className="mt-10">
          <SignUpLink dark />
        </div>
      </Reveal>
    </section>
  );
}
