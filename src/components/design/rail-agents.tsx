"use client";

import { AGENT_WORDS, type AgentKind } from "@/lib/domain/design/agents";
import { SITE_CALL_AGENT } from "@/lib/domain/design/site-call";
import { saveCallerName, useCallerInfo } from "@/lib/services/caller";
import { openCoach } from "@/lib/services/coaching";
import { AgentsButton } from "./agents-window";
import { RailCalls } from "./rail-calls";
import { CallerAvatar } from "./settings-caller";

const ROUND =
  "relative grid size-10 place-items-center rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.35)] ring-2 ring-transparent transition group-hover:-translate-y-0.5 group-hover:ring-sun-line group-focus-visible:ring-sun-line motion-reduce:transform-none";

const SHELL = "group flex flex-col items-center outline-none";
const titleOf = (name: string, kind: AgentKind) => `${name}: ${AGENT_WORDS[kind].jobLine}`;

/**
 * The business's agents on the bar, their names and jobs on hover (20 Nov 2026: no names under the rounds) (14 Nov 2026, Martin: "because they
 * aren't people, it's not easy to remember what each is for"; was Charlie for sales calls also the one who books
 * installs?). Two voice agents, alike (their own face or sound wave on graphite): **sales calls** and **post sale**
 * (14 Nov 2026, Martin: "tim should be a second voice agent. he would be for post sale. so he should have the same audio
 * icon"). The chief of staff, which only writes to the team, is off the bar: it is reached from the plus (Your agents).
 * Under the sales assistant, a round for each call it has under way. Then the plus, to add one.
 */
export function RailAgents() {
  const { caller, admin, more, site } = useCallerInfo();
  // On RENUABL's own business the sales agent takes the website's test calls, so it is on the bar before it is named
  // (as the calls name it: Charlie), and naming or voicing it in its chat changes the website's calls.
  const sales = caller.named ? caller : site ? { ...caller, name: SITE_CALL_AGENT } : null;
  // Its chat needs it set up: the first press keeps the name the website's calls already use, then opens it.
  const openSales = async () => {
    if (!caller.named && site) await saveCallerName(SITE_CALL_AGENT).catch(() => null);
    openCoach(null);
  };

  return (
    <span className="flex w-full flex-col items-center gap-2.5">
      {sales && (
        <button
          type="button"
          onClick={() => void openSales()}
          title={site ? `${sales.name}: answers the test calls on renuabl.com.au, and sales calls` : titleOf(sales.name, "sales")}
          className={SHELL}
        >
          <span className={ROUND}>
            <CallerAvatar caller={sales} size={40} />
          </span>
        </button>
      )}
      {/* Each call the sales assistant has under way, as a round of its own under its face. */}
      <RailCalls />
      {/* The sales agents past the first, each opening its own chat. */}
      {more
        .filter((m) => m.named)
        .map((m) => (
          <button key={m.role} type="button" onClick={() => openCoach(null, m.role)} title={titleOf(m.name, "sales")} className={SHELL}>
            <span className={ROUND}>
              <CallerAvatar caller={m} size={40} />
            </span>
          </button>
        ))}
      {admin.named && (
        <button type="button" onClick={() => openCoach(null, "admin")} title={titleOf(admin.name, "admin")} className={SHELL}>
          <span className={ROUND}>
            <CallerAvatar caller={admin} size={40} />
          </span>
        </button>
      )}
      {/* Your agents, and adding one, after a fine rule: it says first whether the new one needs the business's number. */}
      <span className="flex flex-col items-center gap-2.5 [&:not(:has(button))]:hidden">
        <span className="h-px w-6 bg-white/15" aria-hidden />
        <AgentsButton />
      </span>
    </span>
  );
}
