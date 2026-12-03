import { useMemo, useState, useSyncExternalStore } from "react";
import { isRange, sameDay } from "@/web/dates";
import type { DateSel, DateMode } from "@/web/types";

/* Click logic shared by Home and Search. Day mode picks one day (click it again to clear);
   range mode takes a start click, then an end click. */
export function useDateSelection(initial: DateSel | null) {
  const [sel, setSel] = useState<DateSel | null>(initial);
  const [mode, setModeState] = useState<DateMode>("day");
  const [pending, setPending] = useState<Date | null>(null);
  /** Returns true once the selection is complete */
  const pick = (d: Date, asDay = false) => {
    if (mode === "day" || asDay) {
      if (mode !== "day") { setModeState("day"); setPending(null); }
      setSel(!asDay && sel && !isRange(sel) && sameDay(sel.start, d) ? null : { start: d, end: d });
      return true;
    }
    if (!pending) { setPending(d); setSel({ start: d, end: d }); return false; }
    setSel(pending <= d ? { start: pending, end: d } : { start: d, end: pending });
    setPending(null);
    return true;
  };
  const setMode = (m: DateMode) => {
    setModeState(m);
    setPending(null);
    if (m === "day" && isRange(sel)) setSel(null);
  };
  const clear = () => { setSel(null); setPending(null); };
  /* Stop waiting for an end date; keeps the start day selected */
  const settle = () => setPending(null);
  return { sel, mode, pending, pick, setMode, clear, settle };
}

/* True on phone-width screens (same 860px breakpoint as the CSS). */
const PHONE_QUERY = "(max-width: 860px)";
const subscribePhone = (cb: () => void) => {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
export function useIsPhone() {
  return useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE_QUERY).matches, () => false);
}

/* Today's date (midnight, local time). Read from the clock in one place outside render,
   and moves on by itself at midnight while the app stays open. */
const dayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
const subscribeDay = (cb: () => void) => {
  let timer: ReturnType<typeof setTimeout>;
  const arm = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(() => { cb(); arm(); }, next.getTime() - now.getTime() + 50);
  };
  arm();
  return () => clearTimeout(timer);
};
const keyToDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m, d);
};
export function useToday() {
  const key = useSyncExternalStore(subscribeDay, dayKey, dayKey);
  return useMemo(() => keyToDate(key), [key]);
}

/* ─── HomeTab ─────────────────────────────────────────────────────────────── */
/* Home's calendar state lives in AppShell so the shown month and the picked day/range
   survive switching to other tabs and back. */
export function useHomeCalendar() {
  const today = useToday();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const dates = useDateSelection({ start: today, end: today });
  return { year, setYear, month, setMonth, dates };
}
export type HomeCalendar = ReturnType<typeof useHomeCalendar>;
