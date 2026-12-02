import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { IoChevronBack, IoSearch, IoLocationSharp, IoCheckmark } from "react-icons/io5";
import { primaryBtn, btnReset } from "@/web/styles";
import { BG, CARD, CARD2, BORDER, TEXT, SUB, ACCENT_TEXT, RED_TEXT } from "@/web/theme";
import { fmtCoords, getCurrentPoint, searchPlaces, usePlaceName, type GeoPoint, type PlaceResult } from "@/web/location";
import { useT } from "@/web/useT";

/* Where the map starts when there is no location yet and the current one is not available */
const PHILIPPINES: GeoPoint = { lat: 12.8797, lng: 121.774 };

const PIN = L.divIcon({ className: "", html: '<span class="montra-pin-hit"><span class="montra-pin"></span></span>', iconSize: [44, 44], iconAnchor: [22, 22] });

/* The value, once it has stopped changing for `ms` (place names are looked up for this) */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/* ─── LocationPicker ─────────────────────────────────────────────────────── */
/* "Pick on Map": search a place, tap the map or drag the pin, then confirm.
   Full screen on phones, a large dialog on desktop. Rendered into .montra-shell (where the
   theme variables live), outside any transformed dialog. Loaded on demand with Leaflet. */
export default function LocationPicker({ initial, onConfirm, onClose }: {
  initial: GeoPoint | null; onConfirm: (p: GeoPoint) => void; onClose: () => void;
}) {
  const { t, lang } = useT();
  const titleId = useId();
  const [point, setPoint] = useState<GeoPoint | null>(initial);
  const [locating, setLocating] = useState(initial === null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const initialRef = useRef(initial);
  /* Once the user taps, drags or picks a search result, the current location must not move the pin */
  const touched = useRef(false);
  const settled = useSettled(point, 600);
  const place = usePlaceName(settled, lang);
  const placeShown = settled === point ? place : null;

  /* Map: created once */
  useEffect(() => {
    const el = mapEl.current;
    if (!el) return;
    const start = initialRef.current ?? PHILIPPINES;
    const map = L.map(el, { center: [start.lat, start.lng], zoom: initialRef.current ? 17 : 6, zoomControl: false });
    L.control.zoom({ position: "topright" }).addTo(map);
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map);
    map.on("click", (e: L.LeafletMouseEvent) => { touched.current = true; setPoint({ lat: e.latlng.lat, lng: e.latlng.lng }); });
    mapRef.current = map;
    const timer = setTimeout(() => map.invalidateSize(), 120);
    return () => { clearTimeout(timer); map.remove(); mapRef.current = null; markerRef.current = null; };
  }, []);

  /* Pin follows the chosen point; it can be dragged */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!point) { markerRef.current?.remove(); markerRef.current = null; return; }
    if (markerRef.current) { markerRef.current.setLatLng([point.lat, point.lng]); return; }
    const marker = L.marker([point.lat, point.lng], { icon: PIN, draggable: true, keyboard: false }).addTo(map);
    marker.on("dragend", () => { touched.current = true; const ll = marker.getLatLng(); setPoint({ lat: ll.lat, lng: ll.lng }); });
    markerRef.current = marker;
  }, [point]);

  /* No location yet: start from the current one, like the mobile app */
  useEffect(() => {
    if (initialRef.current) return;
    let alive = true;
    getCurrentPoint()
      .then((p) => {
        if (!alive || touched.current) return;
        setPoint(p);
        mapRef.current?.setView([p.lat, p.lng], 17);
      })
      .catch(() => { /* blocked or unavailable: the user can still search or tap the map */ })
      .finally(() => { if (alive) setLocating(false); });
    return () => { alive = false; };
  }, []);

  /* Escape closes; focus moves into the dialog */
  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const runSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearching(true); setSearchFailed(false); setResults(null);
    try {
      const b = mapRef.current?.getBounds();
      setResults(await searchPlaces(q, lang, b && { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() }));
    } catch {
      setSearchFailed(true);
    } finally {
      setSearching(false);
    }
  };

  const choose = (r: PlaceResult) => {
    touched.current = true;
    setPoint(r.point);
    setResults(null);
    mapRef.current?.setView([r.point.lat, r.point.lng], 17);
  };

  const host = document.querySelector(".montra-shell") ?? document.body;
  return createPortal(
    <div className="montra-picker" onClick={onClose}>
      <div ref={panelRef} className="montra-picker-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        onClick={(e) => e.stopPropagation()} style={{ background: BG, border: `1px solid ${BORDER}`, color: TEXT, outline: "none" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
          <button type="button" className="montra-tap" onClick={onClose} aria-label={t("back")} style={{ ...btnReset, width: 44, height: 44, borderRadius: 12 }}>
            <IoChevronBack size={24} color={TEXT} />
          </button>
          <h2 id={titleId} style={{ flex: 1, textAlign: "center", margin: 0, fontSize: 20, fontWeight: 800, color: TEXT }}>{t("pickLocation")}</h2>
          <span style={{ width: 44 }} />
        </div>

        {/* Search (on submit only) */}
        <div style={{ position: "relative", padding: "12px 16px", flexShrink: 0 }}>
          <form role="search" className="montra-picker-search" onSubmit={runSearch} style={{ display: "flex", alignItems: "center", gap: 8, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "0 6px 0 14px" }}>
            <IoSearch size={19} color={SUB} style={{ flexShrink: 0 }} />
            <input type="search" enterKeyHint="search" value={query} onChange={(e) => { setQuery(e.target.value); setSearchFailed(false); }}
              placeholder={t("searchPlace")} aria-label={t("searchPlace")}
              style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", color: TEXT, fontSize: 16, padding: "13px 0" }} />
            <button type="submit" disabled={searching || !query.trim()} style={{
              ...btnReset, minHeight: 40, padding: "0 12px", borderRadius: 10, background: CARD2,
              color: query.trim() ? ACCENT_TEXT : SUB, fontWeight: 700, fontSize: 15, flexShrink: 0,
            }}>{searching ? t("searching") : t("searchAction")}</button>
          </form>
          {(results || searchFailed) && (
            <div role="status" style={{ position: "absolute", left: 16, right: 16, top: "calc(100% - 4px)", zIndex: 2, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: "0 12px 30px rgba(0,0,0,0.35)", overflow: "hidden" }}>
              {searchFailed && <div style={{ padding: "14px 16px", color: RED_TEXT, fontSize: 15 }}>{t("searchFailed")}</div>}
              {results && results.length === 0 && <div style={{ padding: "14px 16px", color: SUB, fontSize: 15 }}>{t("noPlacesFound")}</div>}
              {results?.map((r, i) => (
                <button key={`${r.point.lat},${r.point.lng},${i}`} type="button" onClick={() => choose(r)} style={{
                  display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", padding: "11px 16px", minHeight: 52,
                  background: "transparent", border: "none", borderTop: i ? `1px solid ${BORDER}` : "none", cursor: "pointer",
                }}>
                  <IoLocationSharp size={18} color={ACCENT_TEXT} style={{ flexShrink: 0 }} />
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", color: TEXT, fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
                    {r.detail && <span style={{ display: "block", color: SUB, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.detail}</span>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Map: tap to place the pin, drag to adjust */}
        <div style={{ position: "relative", flex: 1, minHeight: 200 }}>
          <div ref={mapEl} aria-label={t("mapLabel")} style={{ position: "absolute", inset: 0, isolation: "isolate", background: CARD2 }} />
          {locating && (
            <div role="status" style={{ position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)", zIndex: 1, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 100, padding: "8px 16px", fontSize: 15, color: SUB, whiteSpace: "nowrap", boxShadow: "0 6px 18px rgba(0,0,0,0.3)" }}>
              {t("gettingLocation")}
            </div>
          )}
        </div>

        {/* Chosen place + confirm */}
        <div className="montra-picker-foot" style={{ padding: "12px 16px", borderTop: `1px solid ${BORDER}`, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "12px 14px", marginBottom: 12 }}>
            <IoLocationSharp size={20} color={point ? ACCENT_TEXT : SUB} style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }} aria-live="polite">
              <div style={{ fontSize: 16, fontWeight: point ? 600 : 500, color: point ? TEXT : SUB, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {point ? (placeShown ?? fmtCoords(point)) : t("tapOrDrag")}
              </div>
              {point && placeShown && <div style={{ fontSize: 14, color: SUB }}>{fmtCoords(point)}</div>}
            </div>
          </div>
          <button type="button" disabled={!point} onClick={() => { if (point) onConfirm(point); }} style={{
            ...primaryBtn, width: "100%", minHeight: 50, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            opacity: point ? 1 : 0.5, cursor: point ? "pointer" : "not-allowed",
          }}>
            <IoCheckmark size={20} /> {t("confirmLocation")}
          </button>
        </div>
      </div>
    </div>,
    host,
  );
}
