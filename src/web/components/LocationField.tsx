import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { IoLocationSharp, IoNavigate, IoMap, IoCloseCircle } from "react-icons/io5";
import { fieldLabel, btnReset } from "@/web/styles";
import { TEXT, SUB, CARD, BORDER, ACCENT_TEXT, RED_TEXT, aTint } from "@/web/theme";
import type { TKey } from "@/web/i18n";
import { fmtCoords, getCurrentPoint, usePlaceName, type GeoPoint, type LocateError } from "@/web/location";
import { MapPreview } from "@/web/components/MapPreview";
import { useT } from "@/web/useT";

const loadPicker = () => import("@/web/components/LocationPicker");
const LocationPicker = lazy(loadPicker);

const ERR_KEY: Record<LocateError, TKey> = { denied: "locDenied", failed: "locFailed", unsupported: "locUnsupported" };
type Source = "current" | "map";

/* ─── LocationField ──────────────────────────────────────────────────────── */
/* Optional location for Add and Edit, like the mobile app: "Current" uses the browser's
   position (it asks for permission first), "Pick on Map" opens a map to search, tap or drag.
   Nothing is captured until the user chooses one. */
export function LocationField({ value, onChange, label }: { value: GeoPoint | null; onChange: (p: GeoPoint | null) => void; label: TKey }) {
  const { t, lang } = useT();
  const [source, setSource] = useState<Source | null>(null);
  const [busy, setBusy] = useState<Source | null>(null);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<TKey | null>(null);
  const pickBtn = useRef<HTMLButtonElement>(null);
  const place = usePlaceName(value, lang);

  const pickCurrent = async () => {
    setBusy("current"); setError(null);
    try {
      onChange(await getCurrentPoint());
      setSource("current");
    } catch (e) {
      setError(ERR_KEY[e as LocateError] ?? "locFailed");
    } finally {
      setBusy(null);
    }
  };

  /* Download the map code first, so a bad connection shows a message instead of nothing */
  const openPicker = async () => {
    setBusy("map"); setError(null);
    try {
      await loadPicker();
      setPicking(true);
    } catch {
      setError("mapLoadFailed");
    } finally {
      setBusy(null);
    }
  };

  const closePicker = useCallback(() => { setPicking(false); pickBtn.current?.focus(); }, []);
  const confirm = useCallback((p: GeoPoint) => { onChange(p); setSource("map"); setPicking(false); pickBtn.current?.focus(); }, [onChange]);

  const seg = (id: Source, icon: React.ReactNode, text: string, onClick: () => void, ref?: React.Ref<HTMLButtonElement>) => {
    const active = value !== null && source === id;
    return (
      <button ref={ref} type="button" className="montra-loc-seg" aria-pressed={active} onClick={onClick} disabled={busy !== null} style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 50, padding: "0 10px",
        background: active ? aTint(14) : "transparent", border: "none", cursor: busy ? "wait" : "pointer",
        color: active ? ACCENT_TEXT : TEXT, fontSize: 16, fontWeight: 700,
      }}>
        {icon}{busy === id ? t(id === "current" ? "gettingLocation" : "loadingMap") : text}
      </button>
    );
  };

  return (
    <div>
      <label style={fieldLabel}>{t(label)}</label>
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, overflow: "hidden" }}>
        {/* When narrow (e.g. the Edit dialog on a phone) the icons go above the labels: see .montra-loc-segs */}
        <div role="group" aria-label={t(label)} className="montra-loc-segs" style={{ display: "flex" }}>
          {seg("current", <IoNavigate size={18} color={source === "current" && value ? ACCENT_TEXT : SUB} />, t("locCurrent"), pickCurrent)}
          <span style={{ width: 1, background: BORDER }} />
          {seg("map", <IoMap size={18} color={source === "map" && value ? ACCENT_TEXT : SUB} />, t("locPickOnMap"), openPicker, pickBtn)}
        </div>
        {value && (
          <div style={{ borderTop: `1px solid ${BORDER}`, padding: 10 }}>
            <MapPreview point={value} height={130} label={t("mapLabel")} />
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0 0 4px" }}>
              <IoLocationSharp size={20} color={ACCENT_TEXT} style={{ flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 600, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{place ?? fmtCoords(value)}</div>
                {place && <div style={{ fontSize: 14, color: SUB }}>{fmtCoords(value)}</div>}
              </div>
              <button type="button" className="montra-tap" aria-label={t("removeLocation")} onClick={() => { onChange(null); setSource(null); setError(null); }}
                style={{ ...btnReset, width: 44, height: 44, flexShrink: 0 }}>
                <IoCloseCircle size={22} color={SUB} />
              </button>
            </div>
          </div>
        )}
      </div>
      {error && <div role="alert" style={{ color: RED_TEXT, fontSize: 15, marginTop: 8, lineHeight: 1.4 }}>{t(error)}</div>}
      {picking && (
        <Suspense fallback={null}>
          <LocationPicker initial={value} onConfirm={confirm} onClose={closePicker} />
        </Suspense>
      )}
    </div>
  );
}
