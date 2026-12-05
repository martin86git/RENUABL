import { cleanLeadInboxInput } from "@/lib/domain/design/lead-inbox";
import { answer, readBody, requireMember } from "@/lib/server/design-context";
import {
  businessMailboxes,
  checkTiming,
  keepReadingToday,
  passOverSender,
  leadInboxOf,
  leadInboxPeople,
  recentLeadEmails,
  saveLeadInbox,
  syncLeadInbox,
} from "@/lib/server/design-lead-inbox";
import { allow } from "@/lib/server/rate-limit";
import { MAIL_MOVES, type MailMove } from "@/lib/domain/design/sol-mailbox";
import { mailQueue, moveMailItem } from "@/lib/server/design-sol-mailbox";
import { query } from "@/lib/server/db";
import { solUseThisMonth } from "@/lib/server/design-billing-repo";
import { todayInMarket } from "@/lib/domain/market";

export const maxDuration = 120;

/**
 * The lead inbox (Settings → CRM → Lead inbox, domain/design/lead-inbox.ts), for a member who may change settings.
 * GET: { settings, mailboxes (every connected one in the business, with whose), people (who a new deal can be given
 * to), recent, lastRunAt, lastRun }.
 * POST { do: "save", on, owner, address, label, giveTo, known }: keeps the setting.
 * POST { do: "check" }: checks the mailbox now, as the ten-minute cron does.
 * POST { do: "mail", id, move, reply? }: a person's move on one of Sol's replies or flags (sol-mailbox.ts): send now,
 * hold, let Sol send it, don't send, change the words (which holds it), or done with a flagged one.
 * GET also answers `mail`: Sol's mailbox queue, newest first.
 * Never from a demo (demo.ts) or while viewing as someone.
 */
export async function GET(request: Request) {
  return answer(async () => {
    const who = await requireMember("prices");
    if ("refuse" in who) return who.refuse;
    const id = who.member.businessId;
    // ?stopped=1: only whether Sol has stopped reading for today, for the notice on every page (mailbox-stopped.tsx).
    if (new URL(request.url).searchParams.get("stopped") === "1") {
      const { settings, stopped } = await leadInboxOf(id);
      return Response.json({ ok: true, stopped: settings.on ? (stopped ?? null) : null, address: settings.address });
    }
    const [state, mailboxes, recent, people, mail] = await Promise.all([
      leadInboxOf(id),
      businessMailboxes(id),
      recentLeadEmails(id),
      leadInboxPeople(id),
      mailQueue(id),
    ]);
    // What to expect (5 Dec 2026): when it next checks, and what Sol's email work has taken this month.
    const [timing, uses] = await Promise.all([
      checkTiming(id, state.lastRunAt ?? null),
      solUseThisMonth(id, todayInMarket()).catch(() => []),
    ]);
    const inbox = uses.find((u) => u.use === "inbox");
    return Response.json({
      ok: true,
      ...state,
      mailboxes,
      recent,
      people,
      mail,
      ...timing,
      credits: { count: inbox?.count ?? 0, credits: inbox?.credits ?? 0 },
    });
  });
}

export async function POST(request: Request) {
  return answer(async () => {
    const who = await requireMember("prices");
    if ("refuse" in who) return who.refuse;
    const { member } = who;
    if (member.viewedBy)
      return Response.json({ ok: false, message: "You're viewing as someone else: nothing is changed." }, { status: 403 });
    const read = await readBody(request, 8_000);
    if ("refuse" in read) return read.refuse;
    if (read.body.do === "save") {
      if (!allow(request, "lead-inbox-save", 120))
        return Response.json({ ok: false, message: "Try again in a little while." }, { status: 429 });
      const saved = await saveLeadInbox(member.businessId, cleanLeadInboxInput(read.body), member.email);
      if (!saved.ok) return Response.json(saved, { status: 422 });
      return Response.json({ ok: true, ...(await leadInboxOf(member.businessId)) });
    }
    if (read.body.do === "check") {
      if (!allow(request, "lead-inbox-check", 30))
        return Response.json({ ok: false, message: "Checked a lot just now. Try again shortly." }, { status: 429 });
      const run = await syncLeadInbox(member.businessId);
      return Response.json({ ok: true, run, recent: await recentLeadEmails(member.businessId), mail: await mailQueue(member.businessId) });
    }
    if (read.body.do === "keep-reading") {
      await keepReadingToday(member.businessId);
      return Response.json({ ok: true, ...(await leadInboxOf(member.businessId)) });
    }
    if (read.body.do === "pass-over") {
      const sender = typeof read.body.sender === "string" ? read.body.sender.trim().toLowerCase().slice(0, 254) : "";
      if (!sender.includes("@")) return Response.json({ ok: false, message: "Say which sender." }, { status: 400 });
      await passOverSender(member.businessId, sender);
      return Response.json({ ok: true, ...(await leadInboxOf(member.businessId)) });
    }
    if (read.body.do === "mail") {
      if (!allow(request, "sol-mail-move", 120))
        return Response.json({ ok: false, message: "Try again in a little while." }, { status: 429 });
      const id = typeof read.body.id === "string" ? read.body.id.slice(0, 40) : "";
      const move = read.body.move as MailMove;
      if (!id || !MAIL_MOVES.includes(move)) return Response.json({ ok: false, message: "Say what to do." }, { status: 400 });
      const names = await query<{ name: string }>(`select name from businesses where id = $1`, [member.businessId]);
      const business = { id: member.businessId, name: names[0]?.name ?? "the business" };
      const reply = typeof read.body.reply === "string" ? read.body.reply : undefined;
      const got = await moveMailItem(business, id, move, member.email, reply);
      const mail = await mailQueue(member.businessId);
      if (got === "gone") return Response.json({ ok: false, message: "That one has already moved on.", mail }, { status: 409 });
      if (got === "failed") return Response.json({ ok: false, message: "Gmail couldn't send it just now.", mail }, { status: 502 });
      return Response.json({ ok: true, mail });
    }
    return Response.json({ ok: false, message: "Say what to do." }, { status: 400 });
  });
}
