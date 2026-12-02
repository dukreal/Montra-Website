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

/* ─── Place search (search as you type) ─────────────────────────────────── */
/* Photon (komoot's public server, OpenStreetMap data) is made for search-as-you-type;
   Nominatim forbids that. Results are asked for near `near` and then sorted by distance from it,
   so the closest match comes first. Fair use: the picker waits for a pause in typing, needs
   3+ characters, cancels older requests, and repeated queries come from this cache. */
export type PlaceResult = { point: GeoPoint; name: string; detail: string; km: number | null };

/* Straight-line distance in km (haversine) */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
export const fmtDistance = (km: number) => (km < 1 ? `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m` : km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`);

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: Partial<Record<"name" | "street" | "housenumber" | "district" | "locality" | "city" | "county" | "state" | "country", string>>;
};

/* Finished results only: a cancelled request is never reused */
const searchCache = new Map<string, PlaceResult[]>();

export function searchPlaces(query: string, near: GeoPoint | null, signal?: AbortSignal): Promise<PlaceResult[]> {
  const q = query.trim();
  const key = `${q.toLowerCase()}|${near ? `${near.lat.toFixed(3)},${near.lng.toFixed(3)}` : "-"}`;
  const hit = searchCache.get(key);
  if (hit) return Promise.resolve(hit);
  /* Photon's public server knows en, de and fr names; Philippine places are mostly named in English */
  const params = new URLSearchParams({ q, limit: "10", lang: "en" });
  if (near) {
    params.set("lat", String(near.lat)); params.set("lon", String(near.lng));
    params.set("zoom", "13"); params.set("location_bias_scale", "0.1");
  }
  return fetch(`https://photon.komoot.io/api/?${params}`, { signal })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Place search failed (${r.status})`))))
    .then((json: { features?: PhotonFeature[] }) => {
      const seen = new Set<string>();
      const list: PlaceResult[] = [];
      for (const f of json.features ?? []) {
        const pr = f.properties;
        const [lng, lat] = f.geometry.coordinates;
        const street = [pr.housenumber, pr.street].filter(Boolean).join(" ");
        const name = pr.name || street || pr.city || pr.state;
        if (!name) continue;
        const detail = [pr.name ? street : "", pr.district ?? pr.locality, pr.city, pr.state]
          .filter((x, i, all): x is string => !!x && x !== name && all.indexOf(x) === i).join(", ");
        const id = `${name}|${lat.toFixed(4)},${lng.toFixed(4)}`;
        if (seen.has(id)) continue;
        seen.add(id);
        const point = { lat, lng };
        list.push({ point, name, detail, km: near ? distanceKm(near, point) : null });
      }
      /* Nearest first */
      if (near) list.sort((a, b) => (a.km ?? 0) - (b.km ?? 0));
      const top = list.slice(0, 6);
      searchCache.set(key, top);
      return top;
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
