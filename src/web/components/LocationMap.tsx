import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* ─── LocationMap ────────────────────────────────────────────────────────── */
/* A small, still map with a pin. Loaded on demand (see MapPreview), so Leaflet is
   only downloaded when a location is shown. Panning and zooming are off so the map
   never captures page scrolling on phones; "Open in Maps" is there for a full map.
   Tiles: OpenStreetMap, which requires the attribution shown in the corner. */
export default function LocationMap({ lat, lng, height }: { lat: number; lng: number; height: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const map = L.map(el, {
      center: [lat, lng], zoom: 16,
      zoomControl: false, dragging: false, scrollWheelZoom: false, touchZoom: false,
      doubleClickZoom: false, boxZoom: false, keyboard: false,
    });
    map.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map);
    L.marker([lat, lng], {
      interactive: false, keyboard: false,
      icon: L.divIcon({ className: "", html: '<span class="montra-pin"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
    }).addTo(map);
    /* Dialogs pop in with a scale animation: measure again once it has finished */
    const timer = setTimeout(() => map.invalidateSize(), 300);
    return () => { clearTimeout(timer); map.remove(); };
  }, [lat, lng]);

  /* isolation keeps Leaflet's own z-indexes (up to 1000) inside the map, below menus and dialogs */
  return <div ref={ref} style={{ height, width: "100%", borderRadius: 12, overflow: "hidden", isolation: "isolate", background: "var(--card2)" }} />;
}
