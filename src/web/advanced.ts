import type { TKey } from "@/web/i18n";

/* The two "Advanced" switches in Settings. Both are on by default, so nothing changes until a switch is turned off. */
export const ADVANCED_OPTIONS: { key: "customDate" | "transactionDots"; titleKey: TKey; subKey: TKey }[] = [
  { key: "customDate", titleKey: "customDate", subKey: "customDateSub" },
  { key: "transactionDots", titleKey: "transactionDots", subKey: "transactionDotsSub" },
];
