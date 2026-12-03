import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IoChevronBack, IoChevronForward, IoClose } from "react-icons/io5";
import { SUB, CARD2, BORDER } from "@/web/theme";
import { usePhotoUrls } from "@/web/photos";
import { useT } from "@/web/useT";
import { useDialog } from "@/web/useDialog";

/* ─── PhotoGallery ───────────────────────────────────────────────────────── */
/* Thumbnails in the transaction's detail; tap one to see it full size. */
export function PhotoGallery({ photos }: { photos: readonly string[] }) {
  const { t } = useT();
  const urls = usePhotoUrls(photos);
  const [open, setOpen] = useState<number | null>(null);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);

  /* Focus goes back to the thumbnail of the photo that was showing */
  const close = (at: number) => { setOpen(null); setTimeout(() => thumbs.current[at]?.focus(), 0); };

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {photos.map((p, i) => (
          <button key={p} ref={(el) => { thumbs.current[i] = el; }} type="button" onClick={() => setOpen(i)} aria-label={t("openPhotoN", { n: i + 1 })}
            style={{ aspectRatio: "1", padding: 0, borderRadius: 12, overflow: "hidden", border: `1px solid ${BORDER}`, background: CARD2, cursor: "pointer", minWidth: 0 }}>
            {urls[i]
              ? <img src={urls[i]!} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", maxWidth: "none" }} />
              : <span role="status" style={{ color: SUB, fontSize: 14 }}>…</span>}
          </button>
        ))}
      </div>
      {open !== null && <PhotoViewer urls={urls} start={open} onClose={close} />}
    </>
  );
}

/* Full-size view. Rendered into .montra-shell: the detail dialog's pop-in animation leaves
   a transform that would otherwise misplace this fixed overlay. ←/→ switch, Escape closes. */
function PhotoViewer({ urls, start, onClose }: { urls: (string | null)[]; start: number; onClose: (at: number) => void }) {
  const { t } = useT();
  const titleId = useId();
  const [at, setAt] = useState(start);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const panel = useRef<HTMLDivElement>(null);
  const count = urls.length;
  const go = (d: number) => setAt((i) => (i + d + count) % count);

  /* Focus, Tab and Escape: see useDialog. ←/→ switch photos. */
  useDialog(panel, () => onClose(at));
  useEffect(() => {
    if (count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setAt((i) => (i + 1) % count);
      else if (e.key === "ArrowLeft") setAt((i) => (i - 1 + count) % count);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [count]);

  const btn: React.CSSProperties = { width: 48, height: 48, borderRadius: "50%", border: "none", background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 };
  const url = urls[at];
  const host = document.querySelector(".montra-shell") ?? document.body;
  return createPortal(
    <div className="montra-viewer" onClick={() => onClose(at)}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onClick={(e) => e.stopPropagation()}
        style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", outline: "none" }}>
        <div className="montra-tz" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 12px 0" }}>
          <span id={titleId} style={{ color: "#fff", fontSize: 16, fontWeight: 600, padding: "0 8px" }}>{t("photoOf", { n: at + 1, total: count })}</span>
          <button type="button" onClick={() => onClose(at)} aria-label={t("close")} style={btn}><IoClose size={24} color="#fff" /></button>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: 12 }}>
          {count > 1 && <button type="button" onClick={() => go(-1)} aria-label={t("prevPhoto")} style={btn}><IoChevronBack size={24} color="#fff" /></button>}
          <div style={{ flex: 1, minWidth: 0, height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {url && !failed[at]
              ? <img src={url} alt={t("photoN", { n: at + 1 })} onError={() => setFailed((f) => ({ ...f, [at]: true }))}
                  style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 12, display: "block" }} />
              : <span role="status" style={{ color: "#ddd", fontSize: 16 }}>{failed[at] ? t("photoLoadFailed") : "…"}</span>}
          </div>
          {count > 1 && <button type="button" onClick={() => go(1)} aria-label={t("nextPhoto")} style={btn}><IoChevronForward size={24} color="#fff" /></button>}
        </div>
      </div>
    </div>,
    host,
  );
}
