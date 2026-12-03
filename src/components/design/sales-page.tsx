"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowRight, BookOpenCheck, LogIn, Menu, MessagesSquare, MonitorSmartphone, PencilRuler, PlugZap, X } from "lucide-react";
import { Sunrise } from "./business-brand";
import { LivingHero } from "./living-hero";
import { AiSwitches } from "./hero-ai-panel";
import { LiveSun } from "./live-sun";
import { InterfaceSlide } from "./interface-slide";
import { DemoRequestButton } from "./demo-request";
import { VoiceSlide } from "./voice-slide";
import { Wordmark } from "@/components/ui/primitives";
import { CLOSING, FAQ, LOGO_LINE, ON_THE_GO, SALES_HERO, STICKY, WHAT_IS } from "@/lib/domain/design/sales-page";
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
      <AiSwitches />
      <OnTheGo />
      {/* 3 Dec 2026, Martin: the brain and the designer slides are off the page (the phone designer covers design); the
          voice slide takes the brain's place, its mobile box the hero. */}
      <VoiceSlide signedIn={signedIn} />
      <InterfaceSlide />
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
 * Manage on the go (3 Dec 2026, Martin): after the AI switches, the product on a phone, six real screens with a title
 * and a line each (shade, a battery and the site's extras added the same day). Copy in `ON_THE_GO`.
 */
function OnTheGo() {
  return (
    <section
      id="go"
      aria-labelledby="go-head"
      className="snap-start px-5 pb-16 pt-6 lg:px-8 lg:pb-24 lg:flex lg:min-h-[calc(100dvh-4rem)] lg:flex-col lg:justify-center"
    >
      <div className="mx-auto max-w-6xl">
        <h2 id="go-head" className="text-balance text-center text-[clamp(30px,3.6vw,52px)] font-semibold leading-[1.04] tracking-[-0.04em]">
          {ON_THE_GO.headline}
        </h2>
        <p className="mt-3 text-center text-[clamp(16px,1.3vw,19px)] text-ink-2">{ON_THE_GO.sub}</p>
        <ul className="mt-10 grid gap-x-6 gap-y-6 sm:grid-cols-3 lg:gap-x-10">
          {ON_THE_GO.items.map((it) => (
            <li key={it.key} className="row-span-2 grid grid-rows-subgrid justify-items-center text-center max-sm:mb-8 sm:mb-8">
              <div className="w-full max-w-[16rem] self-end overflow-hidden rounded-[2.2rem] bg-ink p-2 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.shot} alt={it.alt} loading="lazy" className="block w-full rounded-[1.7rem]" />
              </div>
              <div>
                <h3 className="text-[clamp(19px,1.6vw,23px)] font-semibold tracking-[-0.02em]">{it.title}</h3>
                <p className="mt-2 max-w-[19rem] text-[15px] leading-relaxed text-ink-2">{it.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * What RENUABL is (1 Dec 2026, Martin, from HubSpot's "What is HubSpot?"): a heading, one plain paragraph, what it covers
 * and a quiet Powered by AI chip. Copy in `WHAT_IS`.
 */
function WhatIs() {
  return (
    <section
      id="what"
      aria-labelledby="what-head"
      className="snap-start px-5 pb-14 pt-4 lg:px-8 lg:pb-20 lg:pt-6 lg:flex lg:min-h-[calc(100dvh-4rem)] lg:flex-col lg:justify-center"
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="what-head" className="text-[clamp(26px,2.6vw,36px)] font-semibold leading-tight tracking-[-0.03em]">
          {WHAT_IS.headline}
        </h2>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-[13px] font-medium ring-1 ring-line">
            <span aria-hidden className="text-sun-line">
              ✦
            </span>
            {WHAT_IS.chip}
          </span>
        </div>
        {/* The five things it does for them, one a line (3 Dec 2026, Martin). */}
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

const WHAT_ICONS = [MessagesSquare, PencilRuler, PlugZap, BookOpenCheck, MonitorSmartphone] as const;

/** The page's sections, behind the top bar's menu (17 Nov 2026, Martin: the titles across the bar go into a menu). */
const PAGE_LINKS = [
  { href: "#start", label: "Overview" },
  { href: "#what", label: "The all-in-one platform" },
  { href: "#switches", label: "Switch on the AI you need" },
  { href: "#go", label: "Manage on the go" },
  { href: "#voice", label: "Try a test call" },
  { href: "#interface", label: "The interface" },
  { href: "/sol", label: "Setting up Sol" },
] as const;

/**
 * The free-month offer across the very top, above the wordmark (3 Dec 2026, Martin). It is the top bar's own first row (the page snaps to the hero, so a strip above the bar scrolled out of sight); it folds away once
 * the first screen has scrolled by, when the top bar's own Get started comes in. The whole strip starts the sign-up. Gone when the first month isn't free, and for someone signed in.
 */
function OfferStrip({ hidden }: { hidden: boolean }) {
  if (SALES_HERO.offer.length === 0) return null;
  return (
    <Link
      href="/get-started"
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      className={clsx(
        "group flex overflow-hidden transition-[max-height,opacity] duration-300",
        hidden ? "max-h-0 opacity-0" : "max-h-12 opacity-100",
      )}
    >
      <span className="flex w-full items-center justify-center gap-2 bg-ink px-4 py-2 text-[12.5px] font-semibold text-white sm:text-[13.5px]">
        <span className="rounded-full bg-sun-line px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em]">Offer</span>
        <span>{SALES_HERO.offer[0]}</span>
        <span aria-hidden className="text-white/40">
          ·
        </span>
        <span className="text-white/80">{SALES_HERO.offer[1]}</span>
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}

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
        "sticky top-0 z-40 transition-[background-color,backdrop-filter] duration-300 sm:pb-2",
        scrolled ? "bg-canvas/75 backdrop-blur-xl backdrop-saturate-150" : "bg-transparent",
      )}
    >
      {!signedIn && <OfferStrip hidden={pastFold} />}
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
                {SALES_HERO.ctaShort}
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
                  {/* Sign in is always here (3 Dec 2026, Martin: "we need a sign in button in the menu"), Open RENUABL beside it when signed in. */}
                  {signedIn && (
                    <Link
                      href="/design"
                      onClick={() => setOpen(false)}
                      className="block rounded-xl px-3 py-2.5 text-[15px] text-ink-2 hover:bg-surface-2 hover:text-ink"
                    >
                      Open RENUABL
                    </Link>
                  )}
                  <Link
                    href="/design/sign-in"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-surface-2"
                  >
                    <LogIn className="size-4" aria-hidden />
                    Sign in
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

function Faq() {
  return (
    <section
      className="snap-start scroll-mt-20 px-5 pb-24 lg:px-8 lg:pb-32 lg:flex lg:min-h-[calc(100dvh-4rem)] lg:flex-col lg:justify-center"
      aria-labelledby="faq"
    >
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
        <p className="mt-6 text-[18px] leading-relaxed text-white/70">
          {CLOSING.sub.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
        <div className="mt-10">
          <SignUpLink dark />
        </div>
      </Reveal>
    </section>
  );
}
