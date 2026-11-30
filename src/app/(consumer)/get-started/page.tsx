import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GetStartedPage } from "@/components/design/get-started-page";
import { designAccess } from "@/lib/server/design-context";

export const metadata: Metadata = {
  title: "Get started · RENUABL",
  description: "Make your RENUABL Business account, then choose your plan.",
  alternates: { canonical: "/get-started" },
};

/** Get started (signup.ts): someone already in a business goes straight to it. */
export default async function GetStarted() {
  const access = await designAccess().catch(() => null);
  if (access?.state === "ready") redirect("/design");
  return <GetStartedPage />;
}
