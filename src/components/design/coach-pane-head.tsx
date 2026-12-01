"use client";

import { X } from "lucide-react";

/**
 * The strip at the top of a panel beside a voice agent's chat: what it is, and a small X that closes only it
 * (1 Dec 2026, Martin: "i need each window (minus the chat) to have a small x on it, so i dont need to untoggle the
 * menu option"); the icons in the window's header only open a panel.
 */
export function PaneHead({ icon, title, onClose }: { icon: React.ReactNode; title: string; onClose: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface py-2 pl-4 pr-2.5">
      {icon}
      <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{title}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label={`Close ${title}`}
        title="Close"
        className="tap-area grid size-6 shrink-0 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink"
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
