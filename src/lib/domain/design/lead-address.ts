/**
 * Does the address Google found match the one a lead wrote? (4 Dec 2026, Martin: a SolarQuotes lead for
 * "9 Mikkell Ct, Pakenham VIC 3810" was put on the map as 9 Michelle Court, Traralgon VIC 3844: the first
 * suggestion was taken whatever it was.) A lead's address is found by itself, with nobody to pick from the
 * list, so a suggestion is only taken when it agrees with what was written: the same postcode when one was
 * written, else the same suburb; and the same house number when one was written. Anything else, and the
 * deal keeps the address as written with no place on the map, to be found by a person.
 */

export interface FoundPlace {
  line: string;
  suburb: string;
  postcode: string;
}

/** Splits words an email joined ("CtPakenham", "3810Australia") before reading it. */
const unjoin = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/(\d)([A-Za-z]{2,})/g, "$1 $2");

const words = (s: string) =>
  unjoin(s)
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The postcode written: the last four digits standing alone, after a state or at the end. */
export function writtenPostcode(written: string): string | null {
  const typed = unjoin(written);
  const all = typed.match(/\b\d{4}\b/g);
  if (!all) return null;
  const last = all[all.length - 1];
  // "1234 Long Road, Suburb" has no postcode: a lone four-digit number first in the line is a house number.
  if (all.length === 1 && /^\s*(?:\w+\/)?\d{4}\b/.test(typed)) return null;
  return last;
}

/** The house number written ("9", "12A", "3/14" gives 14), or null. */
export function writtenNumber(typed: string): string | null {
  const m = typed.trim().match(/^(?:(?:unit|u|apt|flat)\s*\w+[\s,/]+)?(?:\w+\/)?(\d+[a-z]?)\b/i);
  return m ? m[1].toLowerCase() : null;
}

export function placeMatchesWritten(typed: string, found: FoundPlace): boolean {
  const postcode = writtenPostcode(typed);
  if (postcode) {
    if (found.postcode.trim() !== postcode) return false;
  } else {
    const suburb = words(found.suburb);
    if (!suburb || !` ${words(typed)} `.includes(` ${suburb} `)) return false;
  }
  const number = writtenNumber(typed);
  if (number) {
    const foundNumber = writtenNumber(found.line);
    if (foundNumber !== number) return false;
  }
  return true;
}
