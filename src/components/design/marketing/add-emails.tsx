"use client";

import { Loader2, UserPlus } from "lucide-react";
import { useState } from "react";
import { Button, cn } from "@/components/ui/primitives";
import { CONSENT_WORDS, TYPED_LIMITS, emailsFrom, type ConsentKind } from "@/lib/domain/marketing/contacts";
import { changeContacts } from "@/lib/services/marketing";

const field = "w-full rounded-lg border border-line bg-surface px-3 text-[14px] outline-none focus:border-ink/40";
const KINDS: ConsentKind[] = ["express", "inferred", "unknown"];

/**
 * Typed or pasted email addresses put on a list (the Contacts page's list, and a campaign's send box). Each needs a
 * kind of consent saying how the business may email them; someone already a contact keeps what they have (an
 * unsubscribe is never undone).
 */
export function AddEmails({
  listId,
  listName,
  onDone,
  onClose,
}: {
  listId: string;
  listName: string;
  onDone: () => void;
  onClose?: () => void;
}) {
  const [text, setText] = useState("");
  const [consent, setConsent] = useState<ConsentKind | "">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const read = emailsFrom(text, TYPED_LIMITS.list);
  const needsNote = consent === "express" || consent === "inferred";
  const ready = read.emails.length > 0 && !read.tooMany && consent !== "" && (!needsNote || note.trim());

  async function add() {
    setBusy(true);
    setMsg(null);
    const r = await changeContacts({ do: "add-emails", list: listId, emails: text, consent, note });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.message });
    const a = { added: r.added ?? 0, already: r.already ?? 0, bad: r.bad ?? [] };
    const parts = [
      a.added ? `${a.added} new` : "",
      a.already ? `${a.already} already ${a.already === 1 ? "a contact" : "contacts"} (kept as they were)` : "",
    ].filter(Boolean);
    setMsg({
      ok: true,
      text: `Added to ${listName}: ${parts.join(", ") || "nobody new"}.${a.bad.length ? ` Not read: ${a.bad.join(", ")}.` : ""}`,
    });
    setText("");
    onDone();
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-line bg-canvas p-3.5 text-[13px]">
      <p className="font-medium">Add emails to {listName}</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="jo@example.com, sam@example.com (commas, spaces or one a line)"
        className={cn(field, "py-2")}
      />
      {text.trim() && (
        <p className={cn("text-[12px]", read.bad.length || read.tooMany ? "text-danger" : "text-muted")}>
          {read.tooMany
            ? `Up to ${TYPED_LIMITS.list} at a time. For more, import a sheet.`
            : `${read.emails.length} ${read.emails.length === 1 ? "address" : "addresses"}`}
          {read.bad.length > 0 && ` · not an email: ${read.bad.join(", ")}`}
        </p>
      )}
      <label className="block text-[12px] text-muted">
        How may you email them?
        <select value={consent} onChange={(e) => setConsent(e.target.value as ConsentKind)} className={cn(field, "mt-1 h-9")}>
          <option value="">Choose…</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {CONSENT_WORDS[k].label}
            </option>
          ))}
        </select>
      </label>
      {consent && <p className="text-[12px] text-muted">{CONSENT_WORDS[consent].help}</p>}
      {needsNote && (
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="How they consented, e.g. asked for updates at the expo, 12 Nov"
          className={cn(field, "h-9")}
        />
      )}
      <p className="text-[12px] text-muted">
        Someone already a contact keeps their consent, and anyone who unsubscribed stays unsubscribed.
      </p>
      <div className="flex items-center gap-2">
        <Button size="sm" disabled={!ready || busy} onClick={add}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />} Add to {listName}
        </Button>
        {onClose && (
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
        )}
      </div>
      {msg && <p className={msg.ok ? "text-positive" : "text-danger"}>{msg.text}</p>}
    </div>
  );
}
