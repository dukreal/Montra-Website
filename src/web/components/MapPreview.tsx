import { Component, lazy, Suspense, type ReactNode } from "react";
import { CARD2 } from "@/web/theme";
import type { GeoPoint } from "@/web/location";

const LocationMap = lazy(() => import("@/web/components/LocationMap"));

/* If the map file cannot be downloaded (offline, or replaced by a new deploy), show nothing
   instead of letting the error reach the whole app. The place name and link still show. */
class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error("[Map failed to load]", error); }
  render() { return this.state.failed ? null : this.props.children; }
}

/* ─── MapPreview ─────────────────────────────────────────────────────────── */
export function MapPreview({ point, height, label }: { point: GeoPoint; height: number; label: string }) {
  return (
    <div role="group" aria-label={label}>
      <MapBoundary>
        <Suspense fallback={<div style={{ height, borderRadius: 12, background: CARD2 }} />}>
          <LocationMap lat={point.lat} lng={point.lng} height={height} />
        </Suspense>
      </MapBoundary>
    </div>
  );
}
