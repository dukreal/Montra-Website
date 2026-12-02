import { useEffect, useState } from "react";
import type { Language, Tx } from "@/web/types";

/* ─── Location helpers ───────────────────────────────────────────────────── */
export type GeoPoint = { lat: number; lng: number };
export type LocateError = "denied" | "failed" | "unsupported";

/* A transaction's saved point, or null when it has none */
export const txPoint = (tx: Pick<Tx, "latitude" | "longitude">): GeoPoint | null =>
  typeof tx.latitude === "number" && typeof tx.longitude === "number" ? { lat: tx.latitude, lng: tx.longitude } : null;

/* 5 decimals ≈ 1 m, enough to recognise a place */
export const fmtCoords = (p: GeoPoint) => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;

/* Opens the maps app on phones, Google Maps in the browser elsewhere. No API key needed for links. */
export const mapsLink = (p: GeoPoint) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;

/* Asks the browser for the current position. The browser shows its own permission prompt.
   Works only on https:// or localhost. Rejects with a LocateError. */
export function getCurrentPoint(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator) || !window.isSecureContext) { reject("unsupported" satisfies LocateError); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => reject((err.code === err.PERMISSION_DENIED ? "denied" : "failed") satisfies LocateError),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}

/* ─── Place search (forward geocoding) ───────────────────────────────────── */
/* Nominatim's rules forbid search-as-you-type, so this runs only when the user submits a search.
   Results near the visible map come first (viewbox), but places elsewhere are still found. */
export type PlaceResult = { point: GeoPoint; name: string; detail: string };
export type Bounds = { south: number; west: number; north: number; east: number };

export async function searchPlaces(query: string, lang: Language, near?: Bounds): Promise<PlaceResult[]> {
  const params = new URLSearchParams({ format: "jsonv2", q: query, limit: "5", "accept-language": lang === "filipino" ? "fil,en" : "en" });
  if (near) params.set("viewbox", `${near.west},${near.north},${near.east},${near.south}`);
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const list = (await res.json()) as { lat: string; lon: string; name?: string; display_name: string }[];
  return list.map((r) => {
    const parts = r.display_name.split(", ");
    const name = r.name || parts[0];
    return { point: { lat: Number(r.lat), lng: Number(r.lon) }, name, detail: parts.filter((x) => x !== name).slice(0, 3).join(", ") };
  });
}

/* ─── Place name (reverse geocoding) ─────────────────────────────────────── */
/* OpenStreetMap's free Nominatim service turns a point into "Lahug, Cebu City".
   It is meant for light use (at most one request per second), so results are cached
   and a lookup only happens when a location is shown. Not stored: the table has no address column. */
const cache = new Map<string, Promise<string | null>>();

type NominatimAddress = Partial<Record<
  "neighbourhood" | "suburb" | "quarter" | "village" | "hamlet" | "city_district" | "city" | "town" | "municipality" | "county" | "state",
  string
>>;

function formatPlace(json: { address?: NominatimAddress; display_name?: string }): string | null {
  const a = json.address ?? {};
  const local = a.neighbourhood ?? a.suburb ?? a.quarter ?? a.village ?? a.hamlet ?? a.city_district;
  const town = a.city ?? a.town ?? a.municipality ?? a.county ?? a.state;
  const parts = [local, town].filter((s, i, all): s is string => !!s && all.indexOf(s) === i);
  if (parts.length) return parts.join(", ");
  return json.display_name ? json.display_name.split(", ").slice(0, 2).join(", ") : null;
}

export function placeName(p: GeoPoint, lang: Language): Promise<string | null> {
  const key = `${p.lat.toFixed(4)},${p.lng.toFixed(4)},${lang}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&lat=${p.lat}&lon=${p.lng}&accept-language=${lang === "filipino" ? "fil,en" : "en"}`;
  const req = fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(formatPlace)
    .catch(() => {
      cache.delete(key); /* allow a new try next time */
      return null;
    });
  cache.set(key, req);
  return req;
}

/* The place name for a point, or null while loading, on failure, or without a point */
export function usePlaceName(p: GeoPoint | null, lang: Language): string | null {
  const lat = p?.lat;
  const lng = p?.lng;
  const key = lat === undefined || lng === undefined ? "" : `${lat},${lng},${lang}`;
  const [result, setResult] = useState<{ key: string; name: string | null }>({ key: "", name: null });
  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    let alive = true;
    placeName({ lat, lng }, lang).then((name) => { if (alive) setResult({ key: `${lat},${lng},${lang}`, name }); });
    return () => { alive = false; };
  }, [lat, lng, lang]);
  return result.key === key ? result.name : null;
}
