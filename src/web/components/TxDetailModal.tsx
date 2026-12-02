import { useId, useRef, useState } from "react";
import { IoCash, IoLocationSharp, IoOpenOutline } from "react-icons/io5";
import { fmtDate, fmtTime } from "@/web/dates";
import { getCat, fmtAmt } from "@/web/helpers";
import { overlay, modalBox, btnReset, outlineBtn, dangerBtn, primaryBtn } from "@/web/styles";
import { RED, GREEN, TEXT, SUB, CARD2, BORDER, SURFACE, ON_RED, RED_TEXT, GREEN_TEXT, ACCENT_TEXT } from "@/web/theme";
import type { Tx } from "@/web/types";
import { CatIcon, IcoX } from "@/web/icons";
import { fmtCoords, mapsLink, txPoint, usePlaceName } from "@/web/location";
import { MapPreview } from "@/web/components/MapPreview";
import { PhotoGallery } from "@/web/components/PhotoGallery";
import { useT } from "@/web/useT";
import { useDialog } from "@/web/useDialog";

/* ─── TxDetailModal ──────────────────────────────────────────────────────── */
export function TxDetailModal({ tx, currency, onClose, onDelete, onEdit }: {
  tx: Tx; currency: string; onClose: () => void; onDelete: (id: string) => void; onEdit: (tx: Tx) => void;
}) {
  const { t, lang } = useT();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialog(panel, onClose);
  const point = txPoint(tx);
  const place = usePlaceName(point, lang);
  const isExp = tx.type === "expense";
  const tone = isExp ? RED : GREEN;
  const toneText = isExp ? RED_TEXT : GREEN_TEXT;
  const cat = getCat(tx.type, tx.parent_category);
  const [confirmDel, setConfirmDel] = useState(false);
  const catClr = cat?.color ?? tone;
  const rows = [
    { id: "category", label: t("detailCategory"), value: tx.parent_category || "—" },
    { id: "subcategory", label: t("detailSubcategory"), value: tx.sub_category || "—" },
    { id: "date", label: t("detailDate"), value: fmtDate(tx.created_at) },
    { id: "time", label: t("detailTime"), value: fmtTime(tx.created_at) },
  ];
  return (
    <div style={overlay} onClick={onClose}>
      <div ref={panel} className="montra-pop" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} style={{ ...modalBox, width: 460, padding: 0, overflowX: "hidden", overflowY: "auto", outline: "none" }} onClick={(e) => e.stopPropagation()}>
        {/* Top bar: category + close */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "22px 24px 0" }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: `${catClr}1e`, border: `1px solid ${catClr}55`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {cat ? <CatIcon name={cat.icon} color={cat.color} size={24} /> : <IoCash size={24} color={toneText} />}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div id={titleId} style={{ fontSize: 18, fontWeight: 700, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {tx.sub_category || tx.parent_category || t("uncategorized")}
            </div>
            <div style={{ fontSize: 15, color: SUB, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {tx.sub_category ? tx.parent_category : t("txDetails")}
            </div>
          </div>
          <button className="montra-tap" onClick={onClose} aria-label={t("close")} style={{ ...btnReset, width: 36, height: 36, borderRadius: 10, background: CARD2 }}>
            <IcoX size={18} color={SUB} />
          </button>
        </div>

        {/* Amount */}
        <div style={{ padding: "26px 24px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ fontSize: 40, fontWeight: 800, color: toneText, lineHeight: 1.1, letterSpacing: "-0.02em", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {isExp ? "-" : "+"}{fmtAmt(tx.amount, currency)}
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 14px", borderRadius: 100, border: `1px solid ${tone}55`, color: toneText, fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: tone }} />
            {isExp ? t("expense") : t("income")}
          </span>
        </div>

        {/* Details list */}
        <div style={{ margin: "0 24px", borderTop: `1px solid ${BORDER}` }}>
          {rows.map(({ id, label, value }) => (
            <div key={id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "15px 0", borderBottom: `1px solid ${BORDER}` }}>
              <span style={{ fontSize: 16, color: SUB }}>{label}</span>
              <span style={{ fontSize: 16, color: TEXT, fontWeight: 600, textAlign: "right" }}>{value}</span>
            </div>
          ))}
        </div>

        {tx.notes && (
          <div style={{ margin: "18px 24px 0", background: SURFACE, borderRadius: 12, padding: "14px 16px", borderLeft: `3px solid ${tone}` }}>
            <div style={{ fontSize: 14, color: SUB, fontWeight: 700, letterSpacing: "0.06em", marginBottom: 6 }}>{t("noteLabel")}</div>
            <div style={{ fontSize: 16, color: TEXT, lineHeight: 1.5, wordBreak: "break-word" }}>{tx.notes}</div>
          </div>
        )}
        {tx.image_urls && tx.image_urls.length > 0 && (
          <div style={{ margin: "18px 24px 0" }}>
            <PhotoGallery photos={tx.image_urls} />
          </div>
        )}
        {point && (
          <div style={{ margin: "18px 24px 0" }}>
            <MapPreview point={point} height={150} label={t("mapLabel")} />
            {/* Wraps on narrow screens: the link moves under the place name instead of squeezing it */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 10, marginTop: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "1 1 200px", minWidth: 0 }}>
                <IoLocationSharp size={20} color={ACCENT_TEXT} style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: TEXT, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{place ?? fmtCoords(point)}</div>
                  {place && <div style={{ fontSize: 14, color: SUB, whiteSpace: "nowrap" }}>{fmtCoords(point)}</div>}
                </div>
              </div>
              <a href={mapsLink(point)} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 4px", color: ACCENT_TEXT, fontWeight: 700, fontSize: 15, textDecoration: "none", flexShrink: 0 }}>
                {t("openInMaps")} <IoOpenOutline size={16} />
              </a>
            </div>
          </div>
        )}
        {tx.is_edited && (
          <div style={{ margin: "14px 24px 0", fontSize: 14, color: SUB }}>
            {tx.last_edited_at ? t("editedOn", { date: fmtDate(tx.last_edited_at) }) : t("edited")}
            {tx.original_amount != null && tx.original_amount !== tx.amount ? t("originally", { amount: fmtAmt(tx.original_amount, currency) }) : ""}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: 12, padding: 24 }}>
          {confirmDel ? (
            <>
              <button onClick={() => setConfirmDel(false)} style={outlineBtn}>{t("keep")}</button>
              <button onClick={() => { onDelete(tx.id); onClose(); }} style={{ ...dangerBtn, background: RED, color: ON_RED, border: "none" }}>{t("confirmDelete")}</button>
            </>
          ) : (
            <>
              <button onClick={() => setConfirmDel(true)} style={dangerBtn}>{t("delete")}</button>
              <button onClick={() => onEdit(tx)} style={{ ...primaryBtn, flex: 1 }}>{t("edit")}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
