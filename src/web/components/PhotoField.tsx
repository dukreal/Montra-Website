import { useRef, useState } from "react";
import { IoAdd, IoClose } from "react-icons/io5";
import { fieldLabel } from "@/web/styles";
import { SUB, CARD, CARD2, BORDER, RED_TEXT } from "@/web/theme";
import { MAX_PHOTOS, preparePhoto, usePhotoUrls, type PendingPhoto, type PhotoError } from "@/web/photos";
import { useT } from "@/web/useT";

/* ─── PhotoField ─────────────────────────────────────────────────────────── */
/* "PHOTOS · n/3" with three square slots, like the mobile app.
   `saved` = photos already stored (Edit), `pending` = picked here, uploaded on Save.
   Guests see the slots disabled with a note, because photos need an account. */
export function PhotoField({ saved, pending, onPick, onRemoveSaved, onRemovePending, enabled }: {
  saved: readonly string[];
  pending: readonly PendingPhoto[];
  onPick: (photos: PendingPhoto[]) => void;
  onRemoveSaved: (path: string) => void;
  onRemovePending: (id: string) => void;
  enabled: boolean;
}) {
  const { t } = useT();
  const input = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(0);
  const [error, setError] = useState<PhotoError | null>(null);
  const savedUrls = usePhotoUrls(saved);
  const used = saved.length + pending.length;
  const free = MAX_PHOTOS - used - preparing;

  const pick = async (files: FileList | null) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/") || f.type === "").slice(0, Math.max(0, free));
    if (input.current) input.current.value = ""; /* picking the same file again still works */
    if (!list.length) return;
    setError(null);
    setPreparing((n) => n + list.length);
    const ready: PendingPhoto[] = [];
    for (const f of list) {
      try { ready.push(await preparePhoto(f)); }
      catch (e) { setError(e as PhotoError); }
      finally { setPreparing((n) => n - 1); }
    }
    if (ready.length) onPick(ready);
  };

  type Slot = { kind: "saved"; url: string | null; path: string } | { kind: "pending"; url: string; id: string } | { kind: "busy" } | { kind: "empty" };
  const slots: Slot[] = [
    ...saved.map((path, i): Slot => ({ kind: "saved", url: savedUrls[i], path })),
    ...pending.map((p): Slot => ({ kind: "pending", url: p.preview, id: p.id })),
    ...Array.from({ length: Math.min(preparing, MAX_PHOTOS - used) }, (): Slot => ({ kind: "busy" })),
  ];
  while (slots.length < MAX_PHOTOS) slots.push({ kind: "empty" });

  const box: React.CSSProperties = { position: "relative", aspectRatio: "1", borderRadius: 14, overflow: "hidden", minWidth: 0 };

  return (
    <div>
      <label style={fieldLabel}>{t("photosLabel")} · {used}/{MAX_PHOTOS}</label>
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${MAX_PHOTOS}, 1fr)`, gap: 10 }}>
          {slots.slice(0, MAX_PHOTOS).map((s, i) => {
            if (s.kind === "empty") {
              return (
                <button key={`e${i}`} type="button" onClick={() => input.current?.click()} disabled={!enabled}
                  aria-label={t("addPhoto")} className="montra-photo-add"
                  style={{ ...box, display: "flex", alignItems: "center", justifyContent: "center", background: CARD2, border: `1.5px dashed ${BORDER}`, cursor: enabled ? "pointer" : "not-allowed", opacity: enabled ? 1 : 0.5 }}>
                  <IoAdd size={30} color={SUB} />
                </button>
              );
            }
            if (s.kind === "busy") {
              return <div key={`b${i}`} role="status" style={{ ...box, display: "flex", alignItems: "center", justifyContent: "center", background: CARD2, border: `1.5px dashed ${BORDER}`, color: SUB, fontSize: 14 }}>{t("preparingPhoto")}</div>;
            }
            return (
              <div key={s.kind === "saved" ? s.path : s.id} style={{ ...box, background: CARD2, border: `1px solid ${BORDER}` }}>
                {s.url
                  ? <img src={s.url} alt={t("photoN", { n: i + 1 })} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", maxWidth: "none" }} />
                  : <div role="status" style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: SUB, fontSize: 14 }}>…</div>}
                <button type="button" aria-label={t("removePhotoN", { n: i + 1 })}
                  onClick={() => (s.kind === "saved" ? onRemoveSaved(s.path) : onRemovePending(s.id))}
                  style={{ position: "absolute", top: 0, right: 0, width: 44, height: 44, display: "flex", alignItems: "flex-start", justifyContent: "flex-end", padding: 6, background: "none", border: "none", cursor: "pointer" }}>
                  <span style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <IoClose size={16} color="#fff" />
                  </span>
                </button>
              </div>
            );
          })}
        </div>
        {!enabled && <div style={{ fontSize: 15, color: SUB, marginTop: 10 }}>{t("signInForPhotos")}</div>}
      </div>
      {error && <div role="alert" style={{ color: RED_TEXT, fontSize: 15, marginTop: 8 }}>{t(error, { mb: 25 })}</div>}
      {/* No "capture": phones then offer both the camera and the photo library */}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => pick(e.target.files)} />
    </div>
  );
}
