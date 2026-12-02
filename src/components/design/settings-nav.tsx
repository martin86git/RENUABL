"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import clsx from "clsx";
import { ui } from "./design-shell";
import { SETTINGS, settingsPath } from "./settings-list";
import { cleanKind, settingsFor } from "@/lib/domain/design/business-kind";
import { useDesignAccount } from "./design-account";

/**
 * The frame every settings page sits in: the settings' own nav down the left
 * (a second column beside the product's sections; a row across the top on a
 * phone), and the page beside it.
 */
export function SettingsFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // An installer or inspector has only the settings their login uses (business-kind.ts).
  const [account] = useDesignAccount();
  const only = settingsFor(cleanKind(account?.signedIn ? account.business?.kind : undefined));
  // RENUABL staff see View as, whatever kind of business they are looking through; nobody else does.
  const staff = Boolean(account?.signedIn && account.staff);
  const groups = SETTINGS.map((g) => ({
    ...g,
    items: g.items.filter((i) => (i.staff ? staff : !only || only.includes(i.slug))),
  })).filter((g) => g.items.length);
  // On a phone the settings are a row that scrolls sideways: bring the page open into view, not the row's start
  // (1 Dec 2026, Martin: Your account opened on a row showing Deal fields and Pipeline automations).
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const on = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !on || nav.scrollWidth <= nav.clientWidth) return;
    const box = nav.getBoundingClientRect();
    const at = on.getBoundingClientRect();
    nav.scrollLeft += at.left - box.left - (box.width - at.width) / 2;
  }, [path, groups.length]);
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <nav
        ref={navRef}
        aria-label="Settings"
        className="no-scrollbar mb-4 flex shrink-0 gap-1 overflow-x-auto rounded-lg bg-surface px-2 py-2 ring-1 ring-line settings-list lg:mb-0 lg:rounded-none lg:ring-0 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:gap-0 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:border-line lg:px-3 lg:py-5"
      >
        <p className="hidden px-3 text-[17px] tracking-tight text-ink lg:block">Settings</p>
        {groups.map((group) => (
          <div key={group.title} className="contents lg:mt-6 lg:block lg:first-of-type:mt-4">
            {/* Each section's name on a light band, its pages indented under a rule, so one section reads apart from the next. */}
            <p className="hidden rounded-md bg-surface-2 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink lg:block">
              {group.title}
            </p>
            <div className="contents lg:ml-4 lg:mt-1.5 lg:block lg:border-l lg:border-line lg:pl-2">
              {group.items.map((item) => {
                const href = item.href ?? settingsPath(item.slug);
                const on = path === href;
                return (
                  <Link
                    key={item.slug}
                    href={href}
                    aria-current={on ? "page" : undefined}
                    className={clsx(
                      "flex h-9 shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 text-[13px] font-medium lg:h-8 lg:px-2.5 lg:text-[12px] lg:whitespace-normal",
                      // Staff's website analytics stands out in the signal orange (30 Nov 2026, Martin).
                      item.slug === "analytics"
                        ? "bg-sun-line font-semibold text-white hover:brightness-105 lg:h-9 lg:text-[13px]"
                        : on
                          ? "bg-primary text-primary-ink"
                          : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.soon && (
                      <span
                        className={clsx(
                          "rounded px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em]",
                          on ? "bg-white/15" : "bg-surface-2 text-muted",
                        )}
                      >
                        Soon
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      {/* A clear gap from the list, so the title, intro and cards share one left edge beside it. */}
      <div className="min-w-0 flex-1 lg:pl-8">{children}</div>
    </div>
  );
}

/** A settings page that has its place and isn't built yet: what it will hold, said plainly. */
export function SettingSoon({ label, soon }: { label: string; soon: string }) {
  return (
    <div className={clsx(ui.page, "max-w-3xl")}>
      <p className={ui.eyebrow}>Settings</p>
      <h1 className="mt-2 text-[28px] leading-tight tracking-tight text-ink">{label}</h1>
      <div className={clsx(ui.card, "mt-6 p-5 sm:p-6")}>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-sun-ink">Not built yet</p>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-2">{soon}</p>
        <p className="mt-3 text-sm text-ink-2">Nothing here affects your quotes or proposals until it is.</p>
      </div>
    </div>
  );
}
