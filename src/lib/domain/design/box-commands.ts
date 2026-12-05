/**
 * Sol's box on Today doubles as the search (5 Dec 2026, Martin: "search can just be eliminated. and lets allow the chat
 * box to also double up as a search box… a / thats in grey that somehow allows you to select a command like customer,
 * deal etc. but then if you type it goes away"). The box's grey placeholder says to type /; a / at the start lists
 * the commands; picking one (or typing its word and a space, as people do: "customer Michae") puts it in the box as a
 * chip, and what follows finds instead of asking Sol. Pure, tested.
 */

export type BoxCommand = "customer" | "deal" | "address";

export const BOX_COMMANDS: readonly { id: BoxCommand; label: string; what: string; words: readonly string[] }[] = [
  {
    id: "customer",
    label: "Customer",
    what: "Find a customer by name, number, email or address",
    words: ["customer", "customers", "contact"],
  },
  { id: "deal", label: "Deal", what: "Find a deal by customer, what it is or where", words: ["deal", "deals", "job"] },
  // Design a roof (5 Dec 2026, Martin: "add an address command to design a roof"): Google's address list, then the
  // designer opened on that roof. "design" is a word for it too ("design 12 Smith St").
  { id: "address", label: "Address", what: "Design a roof: find the street address", words: ["address", "design", "roof"] },
];

/** The box's placeholder: Sol first, then how to find. */
export const BOX_PLACEHOLDER = "Ask Sol anything, or type / to find a customer, deal or address";

/** Ctrl K on Today: go to the box with its / list open. */
export const FIND_IN_BOX = "renuabl:find-in-box";

export const commandOf = (id: BoxCommand) => BOX_COMMANDS.find((c) => c.id === id)!;

/**
 * The commands to list while a / is being typed at the start of the box ("/", "/cu"), else null. Nothing once a space
 * follows or the words match none, so a / mid-sentence or "1/2" never opens it.
 */
export function slashList(text: string): BoxCommand[] | null {
  const m = /^\/([a-z]*)$/i.exec(text);
  if (!m) return null;
  const want = m[1].toLowerCase();
  const found = BOX_COMMANDS.filter((c) => c.words.some((w) => w.startsWith(want))).map((c) => c.id);
  return found.length ? found : null;
}

/**
 * A command typed in full at the start, with what follows: "/customer jo", "/deal ", or the word alone as people write
 * it, "customer Michae". The bare word counts only when what follows reads as a search, not a question for Sol: a few
 * words, no question mark, and not "deals that…" ("which", "that", "with" and the like after it go to Sol).
 */
export function readCommand(text: string): { command: BoxCommand; rest: string } | null {
  const m = /^(\/)?([a-z]+)\s+([\s\S]*)$/i.exec(text);
  if (!m) return null;
  const word = m[2].toLowerCase();
  const command = BOX_COMMANDS.find((c) => c.words.includes(word));
  if (!command) return null;
  const rest = m[3];
  if (!m[1]) {
    if (/\?/.test(rest) || rest.trim().split(/\s+/).length > 4) return null;
    if (/^(that|which|who|with|at|in|on|i|we|have|has|are|is|not|without|gone|need|to|for|from|this|my|our)\b/i.test(rest.trim()))
      return null;
    // The word alone with nothing after it yet is still a question in the making.
    if (!rest.trim()) return null;
    // "design" or "roof" alone is an address only when a street number follows ("design 12 Smith St"), so "design the
    // next install" still goes to Sol.
    if (command.id === "address" && !/^(\d|unit\b|lot\b)/i.test(rest.trim())) return null;
  }
  return { command: command.id, rest };
}

/** What the chip over the words says while a command is on. */
export const CHIP_WORDS: Record<BoxCommand, string> = {
  customer: "Find a customer",
  deal: "Find a deal",
  address: "Design a roof",
};

/** The designer opened on a picked address, as the design home opens one (design-studio.tsx reads ?at= and ?address=). */
export function roofHref(a: { line?: string; suburb?: string; state?: string; postcode?: string; lat: number; lng: number }): string {
  const words = [a.line, a.suburb, a.state, a.postcode].filter(Boolean).join(", ");
  return `/design/roof?at=${a.lat.toFixed(6)},${a.lng.toFixed(6)}&address=${encodeURIComponent(words)}`;
}
