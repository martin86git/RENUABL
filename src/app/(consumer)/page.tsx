import type { Metadata } from "next";
import { SalesPage } from "@/components/design/sales-page";
import { jsonLdHtml, siteJsonLd } from "@/lib/domain/seo";
import { publicSiteUrl } from "@/lib/domain/site";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { designAccess } from "@/lib/server/design-context";
import { signedOutSignInPage } from "@/lib/server/design-sign-in-page";

export const metadata: Metadata = {
  title: { absolute: "RENUABL Business: for solar retailers and installers" },
  description: "Design, quote, sell, approve, book, order, install and get paid, in one place built for Australian solar businesses.",
  alternates: { canonical: "/" },
  // What a link to the front page shows in iMessage and the rest (19 Nov 2026, Martin): the headline and the share
  // picture at /og/business. Setting openGraph here replaces the site-wide one, so it repeats the site details.
  openGraph: {
    type: "website",
    siteName: "RENUABL",
    locale: "en_AU",
    title: "The intelligent way to run your solar business. Powered by AI.",
    description: "Solar design, with AI beside you. Design, quote, propose and install in one place.",
    url: "/",
    images: [
      {
        url: "/og/business",
        width: 1200,
        height: 630,
        alt: "RENUABL: the intelligent way to run your solar business, powered by AI. Sol, RENUABL's AI, with two voice agents orbiting him.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The intelligent way to run your solar business. Powered by AI.",
    description: "Solar design, with AI beside you. Design, quote, propose and install in one place.",
    images: ["/og/business"],
  },
};

/**
 * RENUABL's front page is RENUABL Business (19 Nov 2026, Martin: "switch www.renuabl.com.au/business with
 * www.renuabl.com.au"). It was at /business, which now sends here (next.config.ts, its ad links' utm tags kept); the
 * homeowner homepage it replaced is kept at /homeowners, out of search. Everyone sees the page, signed in or not; a
 * business already signed in gets "Open RENUABL" in place of Sign in.
 */
const FRONT_WAIT_MS = 4_000;

/** What the promise answers, or null if it fails or takes longer than `ms`. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p.catch(() => null), new Promise<null>((done) => setTimeout(() => done(null), ms))]);
}

export default async function HomePage() {
  // Rendered for each visit, before anything below can swallow Next's signal that the page is dynamic.
  await connection();
  // A device that signed in at its business's own sign-in page goes back there while signed out (25 Nov 2026).
  // The page never waits more than a few seconds on the database (4 Dec 2026, Martin hit a 504 here): past that it shows
  // as for someone signed out, which is everything but the Open RENUABL link.
  const team = await within(signedOutSignInPage(), FRONT_WAIT_MS);
  if (team) redirect(team);
  const access = await within(designAccess(), FRONT_WAIT_MS);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(siteJsonLd(publicSiteUrl())) }} />
      <SalesPage signedIn={access?.state === "ready"} />
    </>
  );
}
