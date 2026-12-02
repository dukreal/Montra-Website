import { createContext, useContext, useMemo } from "react";
import { t, txNoun } from "@/web/i18n";
import type { TKey, TVars } from "@/web/i18n";
import type { Language } from "@/web/types";

/* The language of the signed-in app. AppShell provides it from Settings; screens read it with useT(). */
export const LangContext = createContext<Language>("english");

export function useT() {
  const lang = useContext(LangContext);
  return useMemo(() => ({
    lang,
    t: (key: TKey, vars?: TVars) => t(lang, key, vars),
    tx: (count: number) => txNoun(lang, count),
  }), [lang]);
}
