import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { dangerBtn, outlineBtn } from "@/web/styles";
import { BORDER, TEXT, SUB, aTint, ACCENT, ACCENT_TEXT, CARD, ACCENT_THEMES, CARD2, RED, ON_ACCENT, ON_RED, RED_TEXT } from "@/web/theme";
import type { Settings, ThemeMode, TextSize } from "@/web/types";
import { IcoPalette, IcoGlobe, IcoWallet, IcoUser, IcoDoc, IcoHelp, IcoSun, IcoMoon, IcoCheck, IcoSettings } from "@/web/icons";
import type { IP } from "@/web/icons";
import { useIsPhone } from "@/web/hooks";
import { SettingsPhone } from "@/web/tabs/SettingsPhone";
import { Switch } from "@/web/components/Switch";
import { ADVANCED_OPTIONS } from "@/web/advanced";
import { useT } from "@/web/useT";
import { accentNameKey } from "@/web/i18n";
import { APP_VERSION } from "@/web/version";

/* ─── SettingsTab ────────────────────────────────────────────────────────── */
type SettingsSection = "appearance" | "advanced" | "language" | "currency" | "account" | "data" | "about";

export function SettingsTab({ settings, onSave, onClear, txCount, user, onRefresh, onBack }: {
  settings: Settings; onSave: (s: Settings) => void; onClear: () => void | Promise<void>; txCount: number;
  user: User | null; onRefresh?: () => void; onBack: () => void;
}) {
  const isPhone = useIsPhone();
  const { t, tx } = useT();
  const [section, setSection] = useState<SettingsSection>("appearance");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const currencies = [
    { code: "₱", name: t("curPHP"), enabled: true },
    { code: "$", name: t("curUSD"), enabled: false },
    { code: "€", name: t("curEUR"), enabled: false },
  ];

  const navItems: { id: SettingsSection; label: string; Icon: React.FC<IP> }[] = [
    { id: "appearance", label: t("appearance"), Icon: IcoPalette },
    { id: "advanced", label: t("advanced"), Icon: IcoSettings },
    { id: "language", label: t("language"), Icon: IcoGlobe },
    { id: "currency", label: t("currency"), Icon: IcoWallet },
    ...(user ? [{ id: "account" as SettingsSection, label: t("account"), Icon: IcoUser }] : []),
    { id: "data", label: t("data"), Icon: IcoDoc },
    { id: "about", label: t("about"), Icon: IcoHelp },
  ];

  if (isPhone) {
    return <SettingsPhone settings={settings} onSave={onSave} onClear={onClear} txCount={txCount} user={user} onRefresh={onRefresh} onBack={onBack} />;
  }

  const sectionHead = (title: string, sub: string) => (
    <div style={{ marginBottom: 28, paddingBottom: 20, borderBottom: `1px solid ${BORDER}` }}>
      <h3 style={{ margin: 0, color: TEXT, fontSize: 18, fontWeight: 800 }}>{title}</h3>
      <p style={{ margin: "5px 0 0", color: SUB, fontSize: 16 }}>{sub}</p>
    </div>
  );

  const fieldLabel = (label: string) => (
    <div style={{ fontSize: 14, fontWeight: 800, color: SUB, letterSpacing: "0.08em", marginBottom: 10, textTransform: "uppercase" }}>{label}</div>
  );

  return (
    <div className="montra-settings" style={{ display: "flex", gap: 0, minHeight: 500 }}>
      {/* ── Sidebar nav ── */}
      <div className="montra-settings-nav" style={{ width: 220, flexShrink: 0 }}>
        <h2 className="montra-settings-title" style={{ margin: "0 0 20px", fontSize: 22, fontWeight: 800, color: TEXT }}>{t("settings")}</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {navItems.map(item => {
            const active = section === item.id;
            return (
              <button key={item.id} onClick={() => setSection(item.id)} style={{
                display: "flex", alignItems: "center", gap: 10,
                width: "100%", padding: "12px 14px", borderRadius: 10,
                background: active ? aTint(14) : "transparent",
                color: active ? ACCENT_TEXT : SUB,
                border: "none", fontWeight: active ? 700 : 500, fontSize: 16,
                cursor: "pointer", textAlign: "left" as const,
                transition: "background 0.15s, color 0.15s",
              }}>
                <item.Icon size={16} color={active ? ACCENT_TEXT : SUB} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Vertical divider ── */}
      <div style={{ width: 1, background: BORDER, margin: "0 32px", flexShrink: 0 }} />

      {/* ── Content panel ── */}
      <div style={{ flex: 1, minWidth: 0 }}>

        {/* APPEARANCE */}
        {section === "appearance" && (
          <div>
            {sectionHead(t("appearance"), t("appearanceSub"))}

            <div style={{ marginBottom: 28 }}>
              {fieldLabel(t("theme"))}
              <div style={{ display: "flex", gap: 12 }}>
                {([{ mode: "light" as ThemeMode, label: t("light"), Icon: IcoSun }, { mode: "dark" as ThemeMode, label: t("dark"), Icon: IcoMoon }]).map(({ mode, label, Icon }) => {
                  const on = settings.theme === mode;
                  return (
                    <button key={mode} onClick={() => onSave({ ...settings, theme: mode })} style={{
                      display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 10,
                      padding: "18px 0", borderRadius: 14, flex: 1,
                      background: on ? aTint(10) : CARD,
                      border: `2px solid ${on ? ACCENT : BORDER}`,
                      cursor: "pointer", transition: "all 0.15s",
                    }}>
                      <Icon size={22} color={on ? ACCENT_TEXT : SUB} />
                      <span style={{ fontSize: 16, fontWeight: 700, color: on ? ACCENT_TEXT : SUB }}>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: 28 }}>
              {fieldLabel(t("accentColor"))}
              <div style={{ display: "flex", gap: 10 }}>
                {ACCENT_THEMES.map((c) => {
                  const on = settings.accent === c.key;
                  return (
                    <button key={c.key} onClick={() => onSave({ ...settings, accent: c.key })} style={{
                      display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 8,
                      padding: "14px 0", borderRadius: 12, flex: 1,
                      background: on ? `${c.key}15` : CARD,
                      border: `2px solid ${on ? c.key : BORDER}`,
                      cursor: "pointer", transition: "all 0.15s",
                    }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: c.key }} />
                      <span style={{ fontSize: 14, fontWeight: 700, color: on ? c.text[settings.theme] : SUB }}>{accentNameKey(c.key) ? t(accentNameKey(c.key)!) : c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              {fieldLabel(t("textSize"))}
              <div style={{ display: "flex", gap: 10 }}>
                {([{ size: "small" as TextSize, label: t("sizeSmall"), px: 12 }, { size: "medium" as TextSize, label: t("sizeMedium"), px: 16 }, { size: "large" as TextSize, label: t("sizeLarge"), px: 21 }]).map(({ size, label, px }) => {
                  const on = settings.textSize === size;
                  return (
                    <button key={size} onClick={() => onSave({ ...settings, textSize: size })} style={{
                      display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 8,
                      padding: "14px 0", borderRadius: 12, flex: 1,
                      background: on ? aTint(10) : CARD,
                      border: `2px solid ${on ? ACCENT : BORDER}`,
                      cursor: "pointer", transition: "all 0.15s",
                    }}>
                      <span style={{ fontSize: px, fontWeight: 800, color: on ? ACCENT_TEXT : SUB, lineHeight: 1 }}>Aa</span>
                      <span style={{ fontSize: 14, fontWeight: 700, color: on ? ACCENT_TEXT : SUB }}>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ADVANCED */}
        {section === "advanced" && (
          <div>
            {sectionHead(t("advanced"), t("advancedSub"))}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {ADVANCED_OPTIONS.map((o) => {
                const on = settings[o.key];
                return (
                  <button key={o.key} type="button" role="switch" aria-checked={on} onClick={() => onSave({ ...settings, [o.key]: !on })} style={{
                    display: "flex", alignItems: "center", gap: 14, width: "100%", padding: "14px 18px", textAlign: "left" as const,
                    font: "inherit", borderRadius: 13, cursor: "pointer", background: CARD, border: `2px solid ${BORDER}`,
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: TEXT }}>{t(o.titleKey)}</div>
                      <div style={{ fontSize: 15, color: SUB, marginTop: 2 }}>{t(o.subKey)}</div>
                    </div>
                    <Switch on={on} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* LANGUAGE */}
        {section === "language" && (
          <div>
            {sectionHead(t("language"), t("languageSub"))}
            {/* Real radio buttons (visually hidden): Tab reaches the list, ↑/↓ change the choice */}
            <div role="radiogroup" aria-label={t("language")} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {([{ key: "english", label: t("english"), flag: "🇺🇸", sub: t("countryUS"), enabled: true }, { key: "filipino", label: t("filipino"), flag: "🇵🇭", sub: t("countryPH"), enabled: true }] as const).map((l) => {
                const on = settings.language === l.key;
                return (
                  <label key={l.key} className="montra-choice" style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "14px 18px",
                    borderRadius: 13, cursor: l.enabled ? "pointer" : "not-allowed",
                    opacity: l.enabled ? 1 : 0.4,
                    background: on ? aTint(8) : CARD,
                    border: `2px solid ${on ? ACCENT : BORDER}`,
                    transition: "all 0.15s",
                  }}>
                    <input type="radio" name="montra-language" className="montra-sr" checked={on} disabled={!l.enabled} onChange={() => onSave({ ...settings, language: l.key })} />
                    <span aria-hidden="true" style={{ fontSize: 32 }}>{l.flag}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: on ? ACCENT_TEXT : TEXT }}>{l.label}</div>
                      <div style={{ fontSize: 15, color: SUB, marginTop: 2 }}>{l.sub}</div>
                    </div>
                    {!l.enabled && <span style={{ fontSize: 14, fontWeight: 600, color: SUB }}>{t("comingSoon")}</span>}
                    <div style={{
                      width: 20, height: 20, borderRadius: "50%",
                      border: `2px solid ${on ? ACCENT : BORDER}`,
                      background: on ? ACCENT : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0, transition: "all 0.15s",
                    }}>
                      {on && <IcoCheck size={10} color={ON_ACCENT} />}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* CURRENCY */}
        {section === "currency" && (
          <div>
            {sectionHead(t("currency"), t("currencySub"))}
            <div role="radiogroup" aria-label={t("currency")} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {currencies.map((c) => {
                const on = settings.currency === c.code;
                return (
                  <label key={c.code} className="montra-choice" style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "12px 16px",
                    borderRadius: 12, cursor: c.enabled ? "pointer" : "not-allowed",
                    opacity: c.enabled ? 1 : 0.4,
                    background: on ? aTint(8) : CARD,
                    border: `1.5px solid ${on ? ACCENT : BORDER}`,
                    transition: "all 0.15s",
                  }}>
                    <input type="radio" name="montra-currency" className="montra-sr" checked={on} disabled={!c.enabled} onChange={() => onSave({ ...settings, currency: c.code })} />
                    <div aria-hidden="true" style={{
                      width: 42, height: 42, borderRadius: 10, flexShrink: 0,
                      background: on ? aTint(12) : CARD2,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: c.code.length > 1 ? 11 : 16, fontWeight: 800, color: on ? ACCENT_TEXT : SUB,
                    }}>{c.code}</div>
                    <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: on ? ACCENT_TEXT : TEXT }}>{c.name}</span>
                    {!c.enabled && <span style={{ fontSize: 14, fontWeight: 600, color: SUB }}>{t("comingSoon")}</span>}
                    <div style={{
                      width: 20, height: 20, borderRadius: "50%",
                      border: `2px solid ${on ? ACCENT : BORDER}`,
                      background: on ? ACCENT : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0, transition: "all 0.15s",
                    }}>
                      {on && <IcoCheck size={10} color={ON_ACCENT} />}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* ACCOUNT */}
        {section === "account" && user && (
          <div>
            {sectionHead(t("account"), t("accountSub"))}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 20, marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 52, height: 52, borderRadius: "50%", background: aTint(18), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden" }}>
                  {user.user_metadata?.avatar_url
                    ? <img src={user.user_metadata.avatar_url as string} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <span style={{ fontSize: 24, fontWeight: 800, color: ACCENT_TEXT }}>{(user.user_metadata?.full_name as string || user.email || "?")[0].toUpperCase()}</span>}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 18, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.user_metadata?.full_name as string || t("signedIn")}</div>
                  <div style={{ fontSize: 16, color: SUB, marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.email}</div>
                </div>
                <button onClick={onRefresh} style={{
                  background: aTint(9), border: `1px solid ${aTint(27)}`, color: ACCENT_TEXT,
                  borderRadius: 9, padding: "8px 16px", fontSize: 16, fontWeight: 600, cursor: "pointer", flexShrink: 0,
                }}>{t("syncNow")}</button>
              </div>
            </div>
          </div>
        )}

        {/* DATA */}
        {section === "data" && (
          <div>
            {sectionHead(t("data"), user ? t("dataSubCloud") : t("dataSubLocal"))}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24, marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, color: SUB, marginBottom: 6, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" }}>{t("storedTransactions")}</div>
                  <div style={{ fontSize: 36, fontWeight: 800, color: ACCENT_TEXT, lineHeight: 1 }}>{txCount}</div>
                </div>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: aTint(12), display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <IcoDoc size={24} color={ACCENT_TEXT} />
                </div>
              </div>
              <div style={{ fontSize: 15, color: SUB, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${BORDER}` }}>
                {user ? t("dataNoteCloud") : t("dataNoteGuest")}
              </div>
            </div>
            <div style={{ background: "#FF6B6B0d", border: "1px solid #FF6B6B30", borderRadius: 16, padding: 20 }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: RED_TEXT, marginBottom: 6, letterSpacing: "0.04em", textTransform: "uppercase" }}>{t("dangerZone")}</div>
              <div style={{ fontSize: 16, color: SUB, marginBottom: 16, lineHeight: 1.6 }}>
                {user
                  ? t("dangerCloud", { count: txCount, tx: tx(txCount) })
                  : t("dangerLocal", { count: txCount, tx: tx(txCount) })}
              </div>
              {!confirmClear ? (
                <button onClick={() => setConfirmClear(true)} style={{ ...dangerBtn, flex: "none" }}>{t("clearAllData")}</button>
              ) : (
                <div style={{ display: "flex", gap: 10 }}>
                  <button disabled={clearing} onClick={() => setConfirmClear(false)} style={{ ...outlineBtn, flex: "none", padding: "10px 20px", opacity: clearing ? 0.5 : 1 }}>{t("cancel")}</button>
                  <button
                    disabled={clearing}
                    onClick={async () => { setClearing(true); await onClear(); setClearing(false); setConfirmClear(false); }}
                    style={{ ...dangerBtn, flex: "none", background: RED, color: ON_RED, border: "none", opacity: clearing ? 0.7 : 1 }}
                  >
                    {clearing ? t("deleting") : user ? t("yesDeleteEverything") : t("yesDeleteAll")}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABOUT */}
        {section === "about" && (
          <div>
            {sectionHead(t("about"), t("aboutSub"))}
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 32, textAlign: "center", marginBottom: 14 }}>
              <div style={{ width: 64, height: 64, borderRadius: 18, background: aTint(14), border: `2px solid ${aTint(28)}`, margin: "0 auto 18px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <IcoWallet size={28} color={ACCENT_TEXT} />
              </div>
              <div style={{ fontWeight: 800, fontSize: 24, color: TEXT, marginBottom: 4 }}>{t("montraWeb")}</div>
              <div style={{ fontSize: 15, color: SUB, marginBottom: 20 }}>{t("aboutVersion", { v: APP_VERSION })}</div>
              <div style={{ fontSize: 16, color: SUB, lineHeight: 1.8, maxWidth: 320, margin: "0 auto" }}>
                {t("aboutBody")}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
