import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SiteAnalyticsView } from "@/components/admin/site-analytics-view";
import { currentSession } from "@/lib/server/accounts";
import { staffBehind } from "@/lib/server/design-staff-view";

export const metadata = { title: "Website analytics" };

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  await connection();
  // Staff signed in on /admin, or into RENUABL Business with a staff email (Settings → Website analytics).
  const session = await currentSession();
  const staff = session?.role === "staff" || Boolean(await staffBehind().catch(() => null));
  if (!staff) redirect("/login?as=partner&next=/admin/analytics");
  return <SiteAnalyticsView range={(await searchParams).range} base="/admin/analytics" />;
}
