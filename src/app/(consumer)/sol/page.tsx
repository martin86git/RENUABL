import type { Metadata } from "next";
import { SolGuidePage } from "@/components/design/sol-guide-page";

export const metadata: Metadata = {
  title: { absolute: "Set up Sol, RENUABL's AI | RENUABL" },
  description: "How to set up Sol to work your way, with an example of his twelve questions, then Sol at work on the deal feed.",
  alternates: { canonical: "/sol" },
};

/** How to set Sol up, and Sol at work (3 Dec 2026, Martin). */
export default function SolGuide() {
  return <SolGuidePage />;
}
