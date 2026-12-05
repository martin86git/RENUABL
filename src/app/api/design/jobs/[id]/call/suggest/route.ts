import {
  cleanSuggestion,
  contactWords,
  lastContact,
  ruleSuggestion,
  suggestPrompt,
  SUGGEST_SCHEMA,
} from "@/lib/domain/design/call-suggest";
import { callContextLines } from "@/lib/domain/design/call-context";
import { cleanCallerKey, roleOfKey } from "@/lib/domain/install-call";
import { todayInMarket } from "@/lib/domain/market";
import { firstNameToSay } from "@/lib/domain/real-name";
import { readWithClaude } from "@/lib/server/claude-reader";
import { callerOf } from "@/lib/server/design-caller-repo";
import { dealContextInput } from "@/lib/server/design-call-context";
import { answer, requireMember, viewerOf } from "@/lib/server/design-context";
import { jobById } from "@/lib/server/design-crm-repo";
import { allow } from "@/lib/server/rate-limit";
import { withSolCredit } from "@/lib/server/sol-credits";

const validId = (id: string) => /^job_[a-f0-9]{8,64}$/.test(id);

/**
 * GET ?agent= → { about, why, by, customer, phone }: what the agent would call this deal's customer about, read from
 * where the deal is (domain/design/call-suggest.ts), for the dial pad's box. Sol writes it (one quick Sol credit);
 * without him, or with no credits left, it is written by rule. Nothing is sent or kept: the member changes it, and
 * only what they press Call with goes with the call.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/design/jobs/[id]/call/suggest">) {
  return answer(async () => {
    const { id } = await ctx.params;
    const who = await requireMember("publish");
    if ("refuse" in who) return who.refuse;
    const found = validId(id) ? await jobById(who.member.businessId, id, viewerOf(who.member)) : null;
    if (!found) return Response.json({ ok: false, message: "That deal isn't here." }, { status: 404 });
    const key = cleanCallerKey(new URL(request.url).searchParams.get("agent"));
    const agent = await callerOf(who.member.businessId, roleOfKey(key) === "sales" ? key : "sales");
    const today = todayInMarket();
    const input = await dealContextInput(who.member.businessId, id, { today, files: [] });
    const firstName = firstNameToSay(found.customer);
    const customer = { name: found.customer.name, phone: found.customer.phone ?? "" };
    if (!input) return Response.json({ ok: false, message: "That deal couldn't be read just now." }, { status: 502 });
    const rule = ruleSuggestion(input, firstName);

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (apiKey && allow(request, "design-call-suggest", 120)) {
      try {
        const reading = await withSolCredit(
          who.member.businessId,
          "chat",
          who.member.email,
          (ai) =>
            readWithClaude<unknown>(
              [],
              SUGGEST_SCHEMA,
              suggestPrompt({
                agent: agent.name,
                firstName,
                file: callContextLines(input),
                contact: contactWords(lastContact(input), today),
                today,
              }),
              apiKey,
              ai,
            ),
          "quick",
          "call suggestion",
        );
        const sol = reading === "out" ? null : cleanSuggestion(reading);
        if (sol) return Response.json({ ok: true, about: sol.about, why: sol.why || rule.why, by: "sol", customer });
      } catch (e) {
        console.error("call suggestion failed", e instanceof Error ? e.message : e);
      }
    }
    return Response.json({ ok: true, ...rule, customer });
  });
}
