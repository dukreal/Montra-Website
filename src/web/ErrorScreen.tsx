import { Component, type ReactNode } from "react";
import { BG, PANEL, HAIR, INK, SUB, ACCENT } from "@/constants/theme";

/* ─── ErrorScreen ────────────────────────────────────────────────────────── */
/* Wraps the web app (#/app) so a failure shows a message instead of a blank page:
   - "update": the app's code file could not be downloaded (bad connection, or a new
     version replaced it while the page was open). Reloading fixes it.
   - "setup":  the Supabase settings are missing (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).
   - "crash":  any other error while showing a screen.
   It is part of the main bundle and imports nothing from the web app on purpose:
   it must work even when the web app's file failed to download. That is also why its
   few texts live here and not in src/web/i18n.ts (which would add to the landing page). */

type Kind = "update" | "setup" | "crash";

const TEXT = {
  english: {
    update: { title: "Montra couldn't finish loading", body: "Your connection may have dropped, or a newer version of the app is available. Reloading usually fixes this." },
    setup: { title: "Montra isn't set up correctly", body: "The app can't reach its server right now. Please try again later." },
    crash: { title: "Something went wrong", body: "Montra ran into a problem showing this screen. Your saved transactions are not affected. Reloading usually fixes this." },
    reload: "Reload", back: "Back to site", details: "Technical details",
    devSetup: "Developer: add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart npm run dev.",
  },
  filipino: {
    update: { title: "Hindi natapos mag-load ang Montra", body: "Maaaring naputol ang iyong koneksyon, o may mas bagong bersyon ng app. Karaniwang naaayos ito sa pag-reload." },
    setup: { title: "Hindi tama ang setup ng Montra", body: "Hindi maabot ng app ang server nito ngayon. Pakisubukang muli mamaya." },
    crash: { title: "May nangyaring mali", body: "Nagkaproblema ang Montra sa pagpapakita ng screen na ito. Hindi apektado ang iyong mga naka-save na transaksyon. Karaniwang naaayos ito sa pag-reload." },
    reload: "I-reload", back: "Bumalik sa site", details: "Teknikal na detalye",
    devSetup: "Developer: idagdag ang VITE_SUPABASE_URL at VITE_SUPABASE_ANON_KEY sa .env, saka i-restart ang npm run dev.",
  },
} as const;

/* The language saved in this browser (like the Login screen); English otherwise */
function savedLanguage(): keyof typeof TEXT {
  try {
    return JSON.parse(localStorage.getItem("montra-settings") || "{}").language === "filipino" ? "filipino" : "english";
  } catch {
    return "english";
  }
}

function kindOf(error: unknown): Kind {
  const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (/dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk|error loading dynamically/i.test(msg)) return "update";
  if (/supabaseUrl is required|supabaseKey is required|Invalid supabaseUrl/i.test(msg)) return "setup";
  return "crash";
}

export class ErrorScreen extends Component<{ children: ReactNode }, { error: unknown }> {
  state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown) { return { error }; }

  componentDidCatch(error: unknown, info: { componentStack?: string | null }) {
    console.error("[Montra web app error]", error, info.componentStack);
  }

  render() {
    if (this.state.error === null) return this.props.children;
    const lang = savedLanguage();
    const tx = TEXT[lang];
    const kind = kindOf(this.state.error);
    const detail = this.state.error instanceof Error ? this.state.error.message : String(this.state.error);
    const btn: React.CSSProperties = { minHeight: 48, padding: "0 22px", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" };
    return (
      <main lang={lang === "filipino" ? "fil" : "en"} style={{ minHeight: "100vh", background: BG, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, boxSizing: "border-box", fontFamily: "Inter, system-ui, sans-serif" }}>
        <div role="alert" style={{ width: "100%", maxWidth: 480, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 24, padding: 32, boxSizing: "border-box" }}>
          <h1 style={{ margin: 0, color: INK, fontSize: 24, fontWeight: 800, lineHeight: 1.25 }}>{tx[kind].title}</h1>
          <p style={{ margin: "12px 0 0", color: SUB, fontSize: 16, lineHeight: 1.55 }}>{tx[kind].body}</p>
          {kind === "setup" && import.meta.env.DEV && (
            <p style={{ margin: "12px 0 0", color: SUB, fontSize: 15, lineHeight: 1.5 }}>{tx.devSetup}</p>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
            <button type="button" onClick={() => window.location.reload()} style={{ ...btn, flex: "1 1 140px", background: ACCENT, color: "#0b0f0c", border: "none" }}>{tx.reload}</button>
            <button type="button" onClick={() => { window.location.hash = "#/"; window.location.reload(); }} style={{ ...btn, flex: "1 1 140px", background: "transparent", color: INK, border: `1px solid ${HAIR}` }}>{tx.back}</button>
          </div>
          <details style={{ marginTop: 20, color: SUB, fontSize: 14 }}>
            <summary style={{ cursor: "pointer", padding: "6px 0" }}>{tx.details}</summary>
            <code style={{ display: "block", marginTop: 8, padding: 12, background: BG, borderRadius: 10, color: SUB, fontSize: 13, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{detail}</code>
          </details>
        </div>
      </main>
    );
  }
}
