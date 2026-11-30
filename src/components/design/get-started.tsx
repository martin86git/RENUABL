"use client";

/** Opens the front page's Get started card (sales-page.tsx, `GetStartedSheet`) from any Get started on the page. */
export const GET_STARTED = "renuabl:get-started";

export function openGetStarted(e?: { preventDefault: () => void }) {
  e?.preventDefault();
  window.dispatchEvent(new Event(GET_STARTED));
}
