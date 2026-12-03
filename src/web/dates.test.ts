import { afterEach, describe, expect, it, vi } from "vitest";
import { fmtDate, fmtDateSel, inDateSel, isoWeekNum, isRange, mondayOf, sameDay, todayISO } from "@/web/dates";

/* These run with TZ=Asia/Manila (set in vite.config.js), like the app's users. */
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe("todayISO", () => {
  afterEach(() => vi.useRealTimers());

  it("gives the local date, not the UTC date", () => {
    /* 7:30 AM in Manila is still the day before in UTC */
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-05T07:30:00+08:00"));
    expect(todayISO()).toBe("2026-03-05");
  });

  it("pads the month and day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(day(2026, 1, 9));
    expect(todayISO()).toBe("2026-01-09");
  });
});

describe("sameDay / isRange", () => {
  it("ignores the time of day", () => {
    expect(sameDay(new Date(2026, 4, 1, 0, 0), new Date(2026, 4, 1, 23, 59))).toBe(true);
    expect(sameDay(day(2026, 5, 1), day(2026, 5, 2))).toBe(false);
  });

  it("treats a one-day selection as not a range", () => {
    expect(isRange(null)).toBe(false);
    expect(isRange({ start: day(2026, 5, 1), end: day(2026, 5, 1) })).toBe(false);
    expect(isRange({ start: day(2026, 5, 1), end: day(2026, 5, 3) })).toBe(true);
  });
});

describe("inDateSel", () => {
  const sel = { start: day(2026, 12, 1), end: day(2026, 12, 3) };

  it("includes the whole first and last day", () => {
    expect(inDateSel("2026-12-01T00:00:00+08:00", sel)).toBe(true);
    expect(inDateSel("2026-12-03T23:59:59+08:00", sel)).toBe(true);
  });

  it("excludes the days around it", () => {
    expect(inDateSel("2026-11-30T23:59:59+08:00", sel)).toBe(false);
    expect(inDateSel("2026-12-04T00:00:00+08:00", sel)).toBe(false);
  });

  it("uses local time for UTC timestamps", () => {
    /* 16:30 UTC on Dec 3 is already Dec 4 in Manila */
    expect(inDateSel("2026-12-03T16:30:00Z", sel)).toBe(false);
  });
});

describe("fmtDate / fmtDateSel", () => {
  it("formats a single date", () => {
    expect(fmtDate(day(2026, 12, 3))).toBe("Dec 3, 2026");
  });

  it("shows a one-day selection as one date", () => {
    expect(fmtDateSel({ start: day(2026, 12, 3), end: day(2026, 12, 3) })).toBe("Dec 3, 2026");
  });

  it("writes the year once for a range inside one year", () => {
    expect(fmtDateSel({ start: day(2026, 11, 28), end: day(2026, 12, 3) })).toBe("Nov 28 – Dec 3, 2026");
  });

  it("writes both years for a range across years", () => {
    expect(fmtDateSel({ start: day(2026, 12, 30), end: day(2027, 1, 2) })).toBe("Dec 30, 2026 – Jan 2, 2027");
  });
});

describe("mondayOf / isoWeekNum", () => {
  it("finds the Monday of the week (Sunday belongs to the week before)", () => {
    expect(mondayOf(day(2026, 12, 3))).toEqual(day(2026, 11, 30)); // Thursday
    expect(mondayOf(day(2026, 11, 30))).toEqual(day(2026, 11, 30)); // Monday itself
    expect(mondayOf(day(2026, 12, 6))).toEqual(day(2026, 11, 30)); // Sunday
  });

  it("does not change the date it is given", () => {
    const d = day(2026, 12, 3);
    mondayOf(d);
    expect(d).toEqual(day(2026, 12, 3));
  });

  it("numbers weeks the ISO way", () => {
    expect(isoWeekNum(day(2026, 1, 1))).toBe(1);
    expect(isoWeekNum(day(2027, 1, 1))).toBe(53); // a Friday: still in week 53 of 2026
    expect(isoWeekNum(day(2026, 12, 3))).toBe(49);
  });
});
