import { HOOK_PER_HOUR } from "@/lib/domain/design/lead-hook";
import { dbConfigured } from "@/lib/server/db";
import { takeHookPost } from "@/lib/server/design-lead-hook";
import { allow } from "@/lib/server/rate-limit";

/** The most a post may carry: a lead is a handful of fields. */
const MAX_BYTES = 64_000;

/**
 * A business's lead webhook (domain/design/lead-hook.ts): Zapier, a website form or a lead provider POSTs a lead here,
 * as JSON or a form, and it becomes a deal at Lead in that business's CRM. No sign-in: the address's 48-hex token is the
 * key, so it is kept private (Settings → CRM → Zapier makes a new one when it leaks). What is posted is read as
 * plain text, never followed.
 */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!dbConfigured()) return Response.json({ ok: false, message: "Not set up." }, { status: 503 });
  if (!allow(request, `lead-hook:${token}`, HOOK_PER_HOUR))
    return Response.json({ ok: false, message: "Too many leads to this address for now. Try again in an hour." }, { status: 429 });
  const body = await readPost(request);
  if (body === "large") return Response.json({ ok: false, message: "That is too large for one lead." }, { status: 413 });
  try {
    const answer = await takeHookPost(token, body);
    return Response.json(answer.body, { status: answer.status });
  } catch (e) {
    console.error("lead webhook: a lead couldn't be taken", e instanceof Error ? e.message : e);
    return Response.json({ ok: false, message: "The lead couldn't be taken just now. Send it again." }, { status: 500 });
  }
}

export function GET() {
  return Response.json({ ok: false, message: "Send leads here with POST, as JSON or a form." }, { status: 405 });
}

/** The post's fields: JSON, or a form (Zapier's Form payload, an HTML form). Null when it can't be read. */
async function readPost(request: Request): Promise<Record<string, unknown> | null | "large"> {
  const type = request.headers.get("content-type") ?? "";
  let text: string;
  try {
    text = await request.text();
  } catch {
    return null;
  }
  if (text.length > MAX_BYTES) return "large";
  if (type.includes("application/x-www-form-urlencoded")) return Object.fromEntries(new URLSearchParams(text));
  if (type.includes("multipart/form-data")) {
    try {
      const form = await new Response(text, { headers: { "content-type": type } }).formData();
      return Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
    } catch {
      return null;
    }
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    // Neither JSON nor said: read it as a form, as some senders post without saying.
    return text.includes("=") ? Object.fromEntries(new URLSearchParams(text)) : null;
  }
}
