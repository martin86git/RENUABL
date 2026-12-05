/**
 * Searching the deals on the pipeline (5 Dec 2026, Martin: "need the ability to search for a deal"). Every word typed
 * must be found in the customer's name, the deal's name or its address, in any case and in any order, so "kim cummins"
 * finds Daniel Kim at 34 Cummins Street. Nothing typed matches every deal.
 */
export interface Searchable {
  customerName: string;
  title: string;
  address: string | null;
}

/** The words typed, lower case, with commas and spare spaces taken out. */
export const searchWords = (typed: string): string[] => typed.toLowerCase().replace(/[,]/g, " ").split(/\s+/).filter(Boolean);

export function dealMatches(deal: Searchable, typed: string): boolean {
  const words = searchWords(typed);
  if (words.length === 0) return true;
  const hay = `${deal.customerName} ${deal.title} ${deal.address ?? ""}`.toLowerCase().replace(/[,]/g, " ");
  return words.every((w) => hay.includes(w));
}
