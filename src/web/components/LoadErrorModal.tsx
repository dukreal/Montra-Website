import { overlay, modalBox, outlineBtn, primaryBtn } from "@/web/styles";
import { RED, SUB, TEXT, RED_TEXT } from "@/web/theme";
import { IcoX } from "@/web/icons";
import { useRef } from "react";
import { useT } from "@/web/useT";
import { useDialog } from "@/web/useDialog";

/* ─── LoadErrorModal ─────────────────────────────────────────────────────── */
/* Shown when the signed-in transactions could not be fetched.
   detail: the server's error text, "" when it gave none, or null for no details line. */
export function LoadErrorModal({ detail, onRetry, onClose }: {
  detail: string | null; onRetry: () => void; onClose: () => void;
}) {
  const { t } = useT();
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, onClose);
  return (
    <div style={overlay}>
      <div ref={panel} className="montra-pop" role="dialog" aria-modal="true" aria-labelledby="load-error-title" tabIndex={-1} style={{ ...modalBox, width: 440, padding: 28, outline: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#FF6B6B1e", border: `1px solid ${RED}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <IcoX size={20} color={RED_TEXT} />
          </div>
          <h3 id="load-error-title" style={{ margin: 0, color: TEXT, fontSize: 20, fontWeight: 800, lineHeight: 1.25 }}>{t("loadErrorTitle")}</h3>
        </div>
        <p style={{ margin: "0 0 8px", color: SUB, fontSize: 16, lineHeight: 1.55 }}>
          {t("loadErrorBody")}
        </p>
        {detail !== null && <p style={{ margin: "0 0 20px", color: SUB, fontSize: 14, opacity: 0.8 }}>{t("errorDetails", { detail: detail || t("unknownError") })}</p>}
        <div style={{ display: "flex", gap: 12, marginTop: detail !== null ? 0 : 20 }}>
          <button onClick={onClose} style={outlineBtn}>{t("close")}</button>
          <button onClick={onRetry} autoFocus style={{ ...primaryBtn, flex: 1 }}>{t("retry")}</button>
        </div>
      </div>
    </div>
  );
}