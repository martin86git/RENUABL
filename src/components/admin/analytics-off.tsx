"use client";

import { useEffect, useState } from "react";
import { analyticsOff, setAnalyticsOff } from "@/lib/services/site-analytics";

/** Staff browsing the site shouldn't count as visitors: on by default the first time staff open the page. */
export function AnalyticsOffSwitch() {
  const [off, setOff] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      if (localStorage.getItem("renuabl.analytics.seen-admin") !== "1") {
        localStorage.setItem("renuabl.analytics.seen-admin", "1");
        setAnalyticsOff(true);
      }
    } catch {
      // Storage blocked.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOff(analyticsOff());
  }, []);
  if (off === null) return null;
  return (
    <label className="inline-flex items-center gap-2 text-[13px] text-ink-2">
      <input
        type="checkbox"
        checked={off}
        onChange={(e) => {
          setAnalyticsOff(e.target.checked);
          setOff(e.target.checked);
        }}
      />
      Don&apos;t count my visits from this browser
    </label>
  );
}
