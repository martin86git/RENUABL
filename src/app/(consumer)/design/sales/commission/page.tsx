import type { Metadata } from "next";
import { CommissionTracker } from "@/components/design/commission-tracker";
import { DesignShell } from "@/components/design/design-shell";

export const metadata: Metadata = { title: "Commission", robots: { index: false, follow: false } };

/** Each salesperson's own commission for the period. */
export default function Page() {
  return (
    <DesignShell needsAccount>
      <CommissionTracker />
    </DesignShell>
  );
}
