import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { publicSiteUrl, searchIndexing } from "@/lib/domain/site";
import { AdTags } from "@/components/ad-tags";
import { SiteAnalytics } from "@/components/site-analytics";
import { googleAdsConfig } from "@/lib/domain/google-ads";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

// Brand type: Inter for UI, a light serif for editorial lines, a handwritten script for accents. The fonts are kept in
// the site (./fonts, Latin, from Google Fonts under the SIL Open Font Licence), not fetched from Google at build time:
// on 8 Nov 2026 Google's replies started breaking the build ("next/font/google queries have exactly one entry").
const inter = localFont({
  variable: "--font-inter",
  src: [{ path: "./fonts/inter-latin.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
});
const serif = localFont({
  variable: "--font-serif",
  src: [
    { path: "./fonts/source-serif-4-300-latin.woff2", weight: "300", style: "normal" },
    { path: "./fonts/source-serif-4-400-latin.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
});
const script = localFont({
  variable: "--font-script",
  src: [
    { path: "./fonts/caveat-400-latin.woff2", weight: "400", style: "normal" },
    { path: "./fonts/caveat-500-latin.woff2", weight: "500", style: "normal" },
  ],
  display: "swap",
});
// The faces a business may set its proposals in (FONTS in domain/design/brand.ts). Not preloaded: only a proposal
// that chooses one loads it.
const lora = localFont({ variable: "--font-lora", src: [{ path: "./fonts/lora-latin.woff2", weight: "400 700" }], preload: false });
const playfair = localFont({
  variable: "--font-playfair",
  src: [{ path: "./fonts/playfair-display-latin.woff2", weight: "400 900" }],
  preload: false,
});
const manrope = localFont({
  variable: "--font-manrope",
  src: [{ path: "./fonts/manrope-latin.woff2", weight: "200 800" }],
  preload: false,
});
const nunito = localFont({ variable: "--font-nunito", src: [{ path: "./fonts/nunito-latin.woff2", weight: "200 1000" }], preload: false });
const grotesk = localFont({
  variable: "--font-grotesk",
  src: [{ path: "./fonts/space-grotesk-latin.woff2", weight: "300 700" }],
  preload: false,
});
const proposalFaces = [lora, playfair, manrope, nunito, grotesk].map((f) => f.variable).join(" ");
// Figures in the roof designer (.theme-studio). Not preloaded: only that product uses it.
const mono = localFont({
  variable: "--font-mono",
  src: [
    { path: "./fonts/jetbrains-mono-400-latin.woff2", weight: "400", style: "normal" },
    { path: "./fonts/jetbrains-mono-500-latin.woff2", weight: "500", style: "normal" },
    { path: "./fonts/jetbrains-mono-600-latin.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(publicSiteUrl()),
  title: { default: "RENUABL — Renewable energy on your terms", template: "%s · RENUABL" },
  description: "Solar and batteries, sized to your bill. One system made for your home, one installer, one price.",
  // Keep Vercel preview deployments (not the live site) out of search results.
  robots: searchIndexing() ? undefined : { index: false, follow: false },
  openGraph: { type: "website", siteName: "RENUABL", locale: "en_AU" },
  twitter: { card: "summary_large_image" },
  // Added to an iPhone's home screen, it opens full screen like an app (21 Nov 2026, Martin; manifest.ts).
  appleWebApp: { capable: true, title: "RENUABL", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Only on the signed-in product's pages (/design…); the shell keeps it in step from there (dark-mode.ts).
const DARK_BOOT = `try{if(location.pathname.indexOf("/design")===0&&localStorage.getItem("renuabl.design.dark")==="1")document.documentElement.classList.add("studio-dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-AU"
      className={`${inter.variable} ${serif.variable} ${script.variable} ${mono.variable} ${proposalFaces} h-full antialiased`}
      // The dark mode script below may add a class before React wakes (dark-mode.ts).
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        {/* Dark mode for RENUABL Business, put on before the first paint so a hard load never flashes light. */}
        <script dangerouslySetInnerHTML={{ __html: DARK_BOOT }} />
        {children}
        {/* Google Ads IDs are public; read here so short Vercel names (GADS_*) work. */}
        <AdTags googleAds={googleAdsConfig(process.env)} />
        <Analytics />
        <SiteAnalytics />
      </body>
    </html>
  );
}
