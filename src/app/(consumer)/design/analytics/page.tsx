import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SiteAnalyticsView } from "@/components/admin/site-analytics-view";
import { DesignShell } from "@/components/design/design-shell";
import { currentSession } from "@/lib/server/accounts";
import { staffBehind } from "@/lib/server/design-staff-view";

export const metadata: Metadata = { title: "Website analytics", robots: { index: false, follow: false } };

/** renuabl.com.au's website analytics as a page of RENUABL Business, for staff only (30 Nov 2026, Martin). */
export default async function Page({ searchParams }: PageProps<"/design/analytics">) {
  await connection();
  const session = await currentSession();
  const staff = session?.role === "staff" || Boolean(await staffBehind().catch(() => null));
  if (!staff) redirect("/design");
  return (
    <DesignShell needsAccount>
      <SiteAnalyticsView range={(await searchParams).range} base="/design/analytics" />
    </DesignShell>
  );
}
