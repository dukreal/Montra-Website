import { describe, expect, it } from "vitest";
import { fmtAmt, getCat } from "@/web/helpers";
import { distanceKm, fmtCoords, fmtDistance, mapsLink } from "@/web/location";
import { t, txNoun } from "@/web/i18n";

describe("fmtAmt", () => {
  /* The separators follow the computer's language settings (1,234.50 or 1.234,50), so only their positions are checked */
  it("always shows two decimals after the currency sign", () => {
    expect(fmtAmt(5, "₱")).toMatch(/^₱5\D00$/);
    expect(fmtAmt(0.1 + 0.2, "₱")).toMatch(/^₱0\D30$/);
    expect(fmtAmt(1234.5, "$")).toMatch(/^\$1\D?234\D50$/);
  });

  it("drops the minus sign (the colour shows expense or income)", () => {
    expect(fmtAmt(-42, "₱")).toMatch(/^₱42\D00$/);
  });
});

describe("getCat", () => {
  it("finds a category by type and name", () => {
    expect(getCat("expense", "Food & Dining")?.subs).toContain("Groceries");
    expect(getCat("income", "Food & Dining")).toBeUndefined();
    expect(getCat("expense", "No-such-category")).toBeUndefined();
  });
});

describe("location helpers", () => {
  const manila = { lat: 14.5995, lng: 120.9842 };
  const cebu = { lat: 10.3157, lng: 123.8854 };

  it("measures distance in km", () => {
    expect(distanceKm(manila, manila)).toBe(0);
    expect(distanceKm(manila, cebu)).toBeGreaterThan(560);
    expect(distanceKm(manila, cebu)).toBeLessThan(575);
  });

  it("formats distances", () => {
    expect(fmtDistance(0.004)).toBe("10 m");
    expect(fmtDistance(0.234)).toBe("230 m");
    expect(fmtDistance(3.25)).toBe("3.3 km");
    expect(fmtDistance(42.6)).toBe("43 km");
  });

  it("formats coordinates and map links", () => {
    expect(fmtCoords(manila)).toBe("14.59950, 120.98420");
    expect(mapsLink(manila)).toBe("https://www.google.com/maps/search/?api=1&query=14.5995,120.9842");
  });
});

describe("t (translations)", () => {
  it("translates and fills {placeholders}", () => {
    expect(t("english", "income")).toBe("Income");
    expect(t("filipino", "income")).toBe("Kita");
    expect(t("english", "appFooter", { v: "2.3.0" })).toBe("Montra · v2.3.0");
  });

  it("leaves unknown placeholders as they are", () => {
    expect(t("english", "appFooter", {})).toBe("Montra · v{v}");
  });

  it("picks singular or plural nouns", () => {
    expect(txNoun("english", 1)).toBe("transaction");
    expect(txNoun("english", 2)).toBe("transactions");
  });
});
