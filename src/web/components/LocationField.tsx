import { useState } from "react";
import { IoLocationSharp, IoLocationOutline } from "react-icons/io5";
import { fieldLabel, outlineBtn } from "@/web/styles";
import { TEXT, SUB, CARD, BORDER, ACCENT_TEXT, RED_TEXT } from "@/web/theme";
import type { TKey } from "@/web/i18n";
import { fmtCoords, getCurrentPoint, usePlaceName, type GeoPoint, type LocateError } from "@/web/location";
import { MapPreview } from "@/web/components/MapPreview";
import { useT } from "@/web/useT";

const ERR_KEY: Record<LocateError, TKey> = { denied: "locDenied", failed: "locFailed", unsupported: "locUnsupported" };

/* ─── LocationField ──────────────────────────────────────────────────────── */
/* Optional location for Add and Edit. Nothing is captured until the user taps the button. */
export function LocationField({ value, onChange, label }: { value: GeoPoint | null; onChange: (p: GeoPoint | null) => void; label: TKey }) {
  const { t, lang } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<LocateError | null>(null);
  const place = usePlaceName(value, lang);

  const locate = async () => {
    setBusy(true); setError(null);
    try {
      onChange(await getCurrentPoint());
    } catch (e) {
      setError(e as LocateError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label style={fieldLabel}>{t(label)}</label>
      {value ? (
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 10 }}>
          <MapPreview point={value} height={140} label={t("mapLabel")} />
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 4px 4px" }}>
            <IoLocationSharp size={20} color={ACCENT_TEXT} style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{place ?? fmtCoords(value)}</div>
              {place && <div style={{ fontSize: 14, color: SUB }}>{fmtCoords(value)}</div>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, padding: "8px 4px 2px" }}>
            <button type="button" onClick={locate} disabled={busy} style={{ ...outlineBtn, padding: "10px", minHeight: 44, cursor: busy ? "wait" : "pointer" }}>
              {busy ? t("gettingLocation") : t("updateLocation")}
            </button>
            <button type="button" onClick={() => { onChange(null); setError(null); }} disabled={busy} style={{ ...outlineBtn, padding: "10px", minHeight: 44 }}>
              {t("removeLocation")}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={locate} disabled={busy} style={{
          ...outlineBtn, width: "100%", minHeight: 48, background: CARD,
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          color: busy ? SUB : TEXT, cursor: busy ? "wait" : "pointer",
        }}>
          <IoLocationOutline size={19} color={busy ? SUB : ACCENT_TEXT} />
          {busy ? t("gettingLocation") : t("useCurrentLocation")}
        </button>
      )}
      {error && <div role="alert" style={{ color: RED_TEXT, fontSize: 15, marginTop: 8, lineHeight: 1.4 }}>{t(ERR_KEY[error])}</div>}
    </div>
  );
}
