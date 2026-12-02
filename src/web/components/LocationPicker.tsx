import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { IoChevronBack, IoSearch, IoLocationSharp, IoCheckmark } from "react-icons/io5";
import { primaryBtn, btnReset } from "@/web/styles";
import { BG, CARD, CARD2, BORDER, TEXT, SUB, ACCENT_TEXT, RED_TEXT, aTint } from "@/web/theme";
import { fmtCoords, fmtDistance, getCurrentPoint, searchPlaces, usePlaceName, type GeoPoint, type PlaceResult } from "@/web/location";
import { useT } from "@/web/useT";

/* Where the map starts when there is no location yet and the current one is not available */
const PHILIPPINES: GeoPoint = { lat: 12.8797, lng: 121.774 };
/* Search starts at this many characters, after a pause in typing of this long */
const MIN_CHARS = 3;
const TYPING_PAUSE_MS = 350;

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
/* "Pick on Map": search a place (results appear as you type, nearest first),
   tap the map or drag the pin, then confirm.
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
  const [searchState, setSearchState] = useState<"idle" | "loading" | "failed">("idle");
  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const initialRef = useRef(initial);
  /* Once the user taps, drags or picks a search result, the current location must not move the pin */
  const touched = useRef(false);
  /* The user's own position, when known: search results are sorted by distance from it */
  const hereRef = useRef<GeoPoint | null>(null);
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
    map.on("click", (e: L.LeafletMouseEvent) => { touched.current = true; setListOpen(false); setPoint({ lat: e.latlng.lat, lng: e.latlng.lng }); });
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

  /* Where the user is. With no location yet, this also places the pin, like the mobile app.
     When editing a saved location, it is only read if the browser already allows it:
     no permission prompt just for sorting search results. */
  useEffect(() => {
    let alive = true;
    const placePin = initialRef.current === null;
    const find = async () => {
      if (!placePin) {
        const perm = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
        if (perm?.state !== "granted") return;
      }
      const p = await getCurrentPoint();
      if (!alive) return;
      hereRef.current = p;
      if (placePin && !touched.current) {
        setPoint(p);
        mapRef.current?.setView([p.lat, p.lng], 17);
      }
    };
    find()
      .catch(() => { /* blocked or unavailable: the user can still search or tap the map */ })
      .finally(() => { if (alive) setLocating(false); });
    return () => { alive = false; };
  }, []);

  /* Search as you type: 3+ characters, after a short pause; an older request is cancelled */
  const q = query.trim();
  useEffect(() => {
    if (q.length < MIN_CHARS) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setSearchState("loading");
      const c = mapRef.current?.getCenter();
      const near = hereRef.current ?? (c ? { lat: c.lat, lng: c.lng } : null);
      searchPlaces(q, near, ctrl.signal)
        .then((list) => { setResults(list); setActive(-1); setSearchState("idle"); })
        .catch(() => { if (!ctrl.signal.aborted) { setResults(null); setSearchState("failed"); } });
    }, TYPING_PAUSE_MS);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [q]);

  /* Escape closes the picker (the search box handles its own Escape first); focus moves into the dialog */
  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) { e.stopPropagation(); onClose(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onType = (value: string) => {
    setQuery(value);
    setListOpen(true);
    if (value.trim().length < MIN_CHARS) { setResults(null); setSearchState("idle"); }
  };

  const choose = (r: PlaceResult) => {
    touched.current = true;
    setPoint(r.point);
    setListOpen(false);
    mapRef.current?.setView([r.point.lat, r.point.lng], 17);
  };

  /* Results for what is typed now (kept while the list is closed, so ↓ can reopen it) */
  const found = q.length >= MIN_CHARS && results ? results : [];
  const showList = listOpen && q.length >= MIN_CHARS && (results !== null || searchState !== "idle");
  const options = showList ? found : [];

  /* ↓/↑ open the list and move through it, Enter picks (the first one if none is highlighted),
     Escape closes the list (a second Escape closes the picker) */
  const onSearchKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && found.length) {
      e.preventDefault();
      const down = e.key === "ArrowDown";
      setActive((i) => (!showList ? (down ? 0 : found.length - 1) : down ? (i + 1) % found.length : i <= 0 ? found.length - 1 : i - 1));
      setListOpen(true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (found.length) choose(found[showList ? Math.max(active, 0) : 0]);
    } else if (e.key === "Escape" && showList) {
      e.preventDefault(); setListOpen(false); setActive(-1);
    }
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

        {/* Search: results appear as you type (3+ characters), nearest first */}
        <div style={{ position: "relative", padding: "12px 16px", flexShrink: 0 }}>
          <div className="montra-picker-search" style={{ display: "flex", alignItems: "center", gap: 10, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "0 14px" }}>
            <IoSearch size={19} color={SUB} style={{ flexShrink: 0 }} />
            <input type="search" enterKeyHint="search" value={query} onChange={(e) => onType(e.target.value)} onKeyDown={onSearchKey}
              onFocus={() => setListOpen(true)}
              placeholder={t("searchPlace")} aria-label={t("searchPlace")}
              role="combobox" aria-autocomplete="list" aria-expanded={showList} aria-controls={listId}
              aria-activedescendant={active >= 0 && options[active] ? `${listId}-${active}` : undefined}
              style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", color: TEXT, fontSize: 16, padding: "13px 0" }} />
          </div>
          {showList && (
            <div style={{ position: "absolute", left: 16, right: 16, top: "calc(100% - 4px)", zIndex: 2, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, boxShadow: "0 12px 30px rgba(0,0,0,0.35)", overflow: "hidden" }}>
              {searchState === "loading" && !results && <div role="status" style={{ padding: "14px 16px", color: SUB, fontSize: 15 }}>{t("searching")}</div>}
              {searchState === "failed" && <div role="alert" style={{ padding: "14px 16px", color: RED_TEXT, fontSize: 15 }}>{t("searchFailed")}</div>}
              {results && results.length === 0 && searchState !== "failed" && <div role="status" style={{ padding: "14px 16px", color: SUB, fontSize: 15 }}>{t("noPlacesFound")}</div>}
              <div id={listId} role="listbox" aria-label={t("searchPlace")}>
                {options.map((r, i) => (
                  <div key={`${r.point.lat},${r.point.lng},${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}
                    onMouseDown={(e) => e.preventDefault()} onClick={() => choose(r)} onMouseEnter={() => setActive(i)} style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "11px 16px", minHeight: 52, cursor: "pointer",
                      background: i === active ? aTint(10) : "transparent", borderTop: i ? `1px solid ${BORDER}` : "none",
                    }}>
                    <IoLocationSharp size={18} color={ACCENT_TEXT} style={{ flexShrink: 0 }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", color: TEXT, fontSize: 16, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
                      {r.detail && <span style={{ display: "block", color: SUB, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.detail}</span>}
                    </span>
                    {r.km !== null && <span style={{ color: SUB, fontSize: 14, fontWeight: 600, flexShrink: 0 }}>{fmtDistance(r.km)}</span>}
                  </div>
                ))}
              </div>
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
