"use client";

/**
 * Dark mode for RENUABL Business (30 Nov 2026, Martin: "a slightly less dark mode than what we have for admin - for all
 * users to toggle to"). Each person's own choice, kept on the device; while it is on, <html> carries `studio-dark` and
 * globals.css turns the studio's tokens dark. The signed-in shell applies it and takes it off again when it goes, so
 * the signed-out pages and a customer's proposal stay light.
 */
import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";

export const DARK_KEY = "renuabl.design.dark";
/**
 * RENUABL admin's own choice (3 Dec 2026, Martin: "i want the ability to switch off of dark mode when in admin"): admin
 * is dark unless switched off here, apart from the everyday dark mode, so the demo account keeps its own.
 */
export const ADMIN_DARK_KEY = "renuabl.design.admin-dark";
const DARK_CLASS = "studio-dark";
const CHANGED = "renuabl:dark";

function read(): boolean {
  try {
    return window.localStorage.getItem(DARK_KEY) === "1";
  } catch {
    return false;
  }
}

function readAdmin(): boolean {
  try {
    return window.localStorage.getItem(ADMIN_DARK_KEY) !== "0";
  } catch {
    return true;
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

export function setDarkMode(on: boolean, admin = false) {
  if (admin) {
    try {
      window.localStorage.setItem(ADMIN_DARK_KEY, on ? "1" : "0");
    } catch {
      // No storage: nothing to keep.
    }
    window.dispatchEvent(new Event(CHANGED));
    return;
  }
  try {
    if (on) window.localStorage.setItem(DARK_KEY, "1");
    else window.localStorage.removeItem(DARK_KEY);
  } catch {
    // No storage (private mode): the choice lasts for the page.
  }
  document.documentElement.classList.toggle(DARK_CLASS, on);
  window.dispatchEvent(new Event(CHANGED));
}

/** Whether dark mode is on, for a control that shows it; in RENUABL admin, whether admin's dark skin is on. */
export function useDarkMode(admin = false): boolean {
  return useSyncExternalStore(listen, admin ? readAdmin : read, () => admin);
}

const useEarlyEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The shell's: puts the choice on the page while the shell is mounted, and takes it off when it goes. In admin the
 * admin skin (data-admin-skin) does the dark, so the everyday class stays off there.
 */
export function useApplyDarkMode(admin = false) {
  const dark = useDarkMode() && !admin;
  useEarlyEffect(() => {
    document.documentElement.classList.toggle(DARK_CLASS, dark);
  }, [dark]);
  useEffect(() => () => document.documentElement.classList.remove(DARK_CLASS), []);
}
