"use client";

/**
 * Dark mode for RENUABL Business (30 Nov 2026, Martin: "a slightly less dark mode than what we have for admin - for all
 * users to toggle to"). Each person's own choice, kept on the device; while it is on, <html> carries `studio-dark` and
 * globals.css turns the studio's tokens dark. The signed-in shell applies it and takes it off again when it goes, so
 * the signed-out pages and a customer's proposal stay light.
 */
import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";

export const DARK_KEY = "renuabl.design.dark";
const DARK_CLASS = "studio-dark";
const CHANGED = "renuabl:dark";

function read(): boolean {
  try {
    return window.localStorage.getItem(DARK_KEY) === "1";
  } catch {
    return false;
  }
}

function listen(tell: () => void) {
  window.addEventListener(CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
}

export function setDarkMode(on: boolean) {
  try {
    if (on) window.localStorage.setItem(DARK_KEY, "1");
    else window.localStorage.removeItem(DARK_KEY);
  } catch {
    // No storage (private mode): the choice lasts for the page.
  }
  document.documentElement.classList.toggle(DARK_CLASS, on);
  window.dispatchEvent(new Event(CHANGED));
}

/** Whether dark mode is on, for a control that shows it. */
export function useDarkMode(): boolean {
  return useSyncExternalStore(listen, read, () => false);
}

const useEarlyEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The shell's: puts the choice on the page while the shell is mounted, and takes it off when it goes. */
export function useApplyDarkMode() {
  const dark = useDarkMode();
  useEarlyEffect(() => {
    document.documentElement.classList.toggle(DARK_CLASS, dark);
  }, [dark]);
  useEffect(() => () => document.documentElement.classList.remove(DARK_CLASS), []);
}
