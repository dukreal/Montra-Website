import { useEffect, useRef, useState } from "react";
import { IoCash, IoArrowDownCircle, IoArrowUpCircle } from "react-icons/io5";
import { CATS } from "@/web/categories";
import { MONTHS } from "@/web/dates";
import { getCat } from "@/web/helpers";
import { overlay, modalBox, btnReset, fieldLabel, inputStyle, outlineBtn, primaryBtn } from "@/web/styles";
import { RED, GREEN, BORDER, TEXT, SUB, CARD, CARD2, RED_TEXT, GREEN_TEXT } from "@/web/theme";
import type { Tx, TxType } from "@/web/types";
import type { TKey } from "@/web/i18n";
import { CatIcon, IcoX } from "@/web/icons";
import { DatePickerModal } from "@/web/components/DatePickerModal";
import { LocationField } from "@/web/components/LocationField";
import { txPoint, type GeoPoint } from "@/web/location";
import { PhotoField } from "@/web/components/PhotoField";
import { discardPending, type PendingPhoto } from "@/web/photos";

/* What changed in the photos: new ones to upload, saved ones to delete after the save works */
export type PhotoChange = { add: Blob[]; remove: string[] };
import { useT } from "@/web/useT";
import { useDialog } from "@/web/useDialog";

/* Local calendar date of a timestamp as "YYYY-MM-DD" */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* ─── EditModal ──────────────────────────────────────────────────────────── */
/* Edits type, category, subcategory, amount, notes, location and (with Custom Date on) the date.
   Only the original amount and notes are remembered (original_amount / original_notes). */
export function EditModal({ tx, currency, customDate, photosEnabled, onClose, onSave }: {
  tx: Tx; currency: string; customDate: boolean; photosEnabled: boolean; onClose: () => void; onSave: (updated: Tx, photos: PhotoChange) => void;
}) {
  const { t } = useT();
  const [type, setType] = useState<TxType>(tx.type);
  const [parentCat, setParentCat] = useState(tx.parent_category || "");
  const [subCat, setSubCat] = useState(tx.sub_category || "");
  /* Until type or category is changed, the saved values are kept as they are,
     even if they are not in today's category list (e.g. older or mobile records) */
  const [catTouched, setCatTouched] = useState(false);
  const [amount, setAmount] = useState(tx.amount.toString());
  const [notes, setNotes] = useState(tx.notes || "");
  const created = new Date(tx.created_at);
  const [date, setDate] = useState(() => isoDay(created));
  const [showCal, setShowCal] = useState(false);
  const [location, setLocation] = useState<GeoPoint | null>(() => txPoint(tx));
  const [keptPhotos, setKeptPhotos] = useState<string[]>(() => tx.image_urls ?? []);
  const [newPhotos, setNewPhotos] = useState<PendingPhoto[]>([]);
  /* Free the previews of new photos when the dialog closes */
  const newRef = useRef(newPhotos);
  useEffect(() => { newRef.current = newPhotos; }, [newPhotos]);
  useEffect(() => () => discardPending(newRef.current), []);
  const [error, setError] = useState<TKey | "">("");
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, onClose);

  const isExp = type === "expense";
  const tone = isExp ? RED : GREEN;
  const toneText = isExp ? RED_TEXT : GREEN_TEXT;
  const cats = CATS[type];
  const parentObj = cats.find((c) => c.name === parentCat);
  const cat = getCat(type, parentCat);
  const valid = parseFloat(amount) > 0;
  const [yy, mm, dd] = date.split("-").map(Number);

  const changeType = (tt: TxType) => {
    if (tt === type) return;
    /* Expense and income have different categories, so a new one has to be picked */
    setType(tt); setParentCat(""); setSubCat(""); setCatTouched(true); setError("");
  };

  const handleSave = () => {
    const n = parseFloat(amount);
    if (isNaN(n) || n <= 0) { setError("errAmount"); return; }
    if (catTouched) {
      if (!parentCat) { setError("errCategory"); return; }
      if (parentObj && parentObj.subs.length > 0 && !subCat) { setError("errSubcategory"); return; }
    }
    /* A new date keeps the original time of day */
    const when = customDate
      ? new Date(yy, mm - 1, dd, created.getHours(), created.getMinutes(), created.getSeconds(), created.getMilliseconds())
      : created;
    onSave({
      ...tx,
      type, parent_category: parentCat, sub_category: subCat,
      amount: n, notes,
      created_at: when.toISOString(),
      latitude: location?.lat ?? null,
      longitude: location?.lng ?? null,
      image_urls: keptPhotos.length ? keptPhotos : null,
      is_edited: true,
      last_edited_at: new Date().toISOString(),
      original_amount: tx.is_edited ? tx.original_amount : tx.amount,
      original_notes: tx.is_edited ? tx.original_notes : tx.notes,
    }, { add: newPhotos.map((p) => p.blob), remove: (tx.image_urls ?? []).filter((p) => !keptPhotos.includes(p)) });
    onClose();
  };

  return (
    <>
      <div style={overlay} onClick={onClose}>
        <div ref={panel} className="montra-pop" role="dialog" aria-modal="true" aria-labelledby="edit-title" tabIndex={-1} style={{ ...modalBox, width: 520, padding: 0, outline: "none" }} onClick={(e) => e.stopPropagation()}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "24px 28px", borderBottom: `1px solid ${BORDER}` }}>
            <div style={{ width: 48, height: 48, borderRadius: 14, background: `${cat?.color ?? tone}1e`, border: `1px solid ${cat?.color ?? tone}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {cat ? <CatIcon name={cat.icon} color={cat.color} size={24} /> : <IoCash size={24} color={toneText} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 id="edit-title" style={{ color: TEXT, margin: 0, fontSize: 22, fontWeight: 800 }}>{t("editTransaction")}</h3>
              <div style={{ fontSize: 15, color: SUB, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {isExp ? t("expense") : t("income")} · {subCat || parentCat || t("uncategorized")}
              </div>
            </div>
            <button className="montra-tap" onClick={onClose} aria-label={t("close")} style={{ ...btnReset, width: 36, height: 36, borderRadius: 10, background: CARD2 }}>
              <IcoX size={18} color={SUB} />
            </button>
          </div>

          <div style={{ padding: 28 }}>
            {/* Type */}
            <div role="group" aria-label={t("txType")} style={{ display: "flex", background: CARD2, borderRadius: 12, padding: 4, gap: 4, marginBottom: 22, border: `1px solid ${BORDER}` }}>
              {(["expense", "income"] as TxType[]).map((tt) => {
                const active = type === tt;
                const clr = tt === "expense" ? RED : GREEN;
                const clrText = tt === "expense" ? RED_TEXT : GREEN_TEXT;
                return (
                  <button key={tt} type="button" className="montra-typebtn" aria-pressed={active} onClick={() => changeType(tt)} style={{
                    flex: 1, padding: "9px", borderRadius: 9, cursor: "pointer",
                    background: active ? `${clr}1a` : "transparent",
                    border: active ? `1px solid ${clr}55` : "1px solid transparent",
                    color: active ? clrText : SUB, fontWeight: 700, fontSize: 16,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                  }}>
                    {tt === "expense"
                      ? <IoArrowDownCircle size={17} color={active ? RED_TEXT : SUB} />
                      : <IoArrowUpCircle size={17} color={active ? GREEN_TEXT : SUB} />}
                    {tt === "expense" ? t("expense") : t("income")}
                  </button>
                );
              })}
            </div>

            {/* Amount */}
            <label style={fieldLabel}>{t("amountLabel")}</label>
            <div style={{ position: "relative", marginBottom: 22 }}>
              <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: toneText, fontSize: 24, fontWeight: 700, pointerEvents: "none" }}>{currency}</span>
              <input type="number" aria-label={t("amount")} value={amount} onChange={(e) => { setAmount(e.target.value); setError(""); }}
                style={{ ...inputStyle, paddingLeft: 46, fontSize: 28, fontWeight: 800, color: toneText, outlineColor: toneText, outlineOffset: 0, border: `2px solid ${valid ? `${tone}88` : BORDER}` }} />
            </div>

            {/* Category */}
            <label style={fieldLabel}>{t("categoryLabel")}</label>
            {/* The wrapper lets the grid drop to 2 columns when the dialog is narrow (phones, larger Text Size) */}
            <div className="montra-edit-cats-wrap">
            <div className="montra-edit-cats" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 18 }}>
              {cats.map((c) => {
                const on = parentCat === c.name;
                return (
                  <button key={c.name} type="button" aria-pressed={on} onClick={() => { setParentCat(c.name); setSubCat(""); setCatTouched(true); setError(""); }} style={{
                    display: "flex", flexDirection: "column", alignItems: "center", gap: 5,
                    padding: "10px 4px", borderRadius: 12, cursor: "pointer", minHeight: 44,
                    background: on ? `${c.color}1e` : CARD, border: `1px solid ${on ? c.color : BORDER}`,
                  }}>
                    <CatIcon name={c.icon} color={c.color} size={20} />
                    <span style={{ fontSize: 14, color: TEXT, fontWeight: 600, textAlign: "center", lineHeight: 1.25 }}>{c.name.split(" & ")[0]}</span>
                  </button>
                );
              })}
            </div>
            </div>

            {/* Subcategory */}
            {parentObj && parentObj.subs.length > 0 && (
              <>
                <label style={fieldLabel}>{t("subcategoryLabel")}</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
                  {parentObj.subs.map((sub) => {
                    const on = subCat === sub;
                    return (
                      <button key={sub} type="button" aria-pressed={on} onClick={() => { setSubCat(sub); setCatTouched(true); setError(""); }} style={{
                        padding: "7px 14px", borderRadius: 100, minHeight: 38, cursor: "pointer",
                        background: on ? `${parentObj.color}20` : CARD, border: `1px solid ${on ? parentObj.color : BORDER}`,
                        color: on ? TEXT : SUB, fontSize: 16, fontWeight: 600,
                      }}>{sub}</button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Date: editable only with Custom Date on, like Add */}
            <label style={fieldLabel}>{t("dateLabel")}</label>
            {customDate ? (
              <button type="button" onClick={() => setShowCal(true)} style={{ ...inputStyle, textAlign: "left", cursor: "pointer", marginBottom: 22 }}>
                {`${MONTHS[mm - 1]} ${dd}, ${yy}`}
              </button>
            ) : (
              <div style={{ marginBottom: 22 }}>
                <div style={{ ...inputStyle, color: SUB }}>{`${MONTHS[mm - 1]} ${dd}, ${yy}`}</div>
                <div style={{ fontSize: 14, color: SUB, marginTop: 6 }}>{t("dateLocked")}</div>
              </div>
            )}

            {/* Location */}
            <div style={{ marginBottom: 22 }}>
              <LocationField value={location} onChange={setLocation} label="locationLabelPlain" />
            </div>

            {/* Photos */}
            <div style={{ marginBottom: 22 }}>
              <PhotoField saved={keptPhotos} pending={newPhotos} enabled={photosEnabled}
                onPick={(ready) => setNewPhotos((p) => [...p, ...ready])}
                onRemoveSaved={(path) => setKeptPhotos((p) => p.filter((x) => x !== path))}
                onRemovePending={(id) => setNewPhotos((p) => { discardPending(p.filter((x) => x.id === id)); return p.filter((x) => x.id !== id); })} />
            </div>

            {/* Notes */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <label style={fieldLabel}>{t("notesLabelPlain")}</label>
              <span style={{ fontSize: 14, color: notes.length >= 150 ? RED_TEXT : SUB, fontWeight: 600 }}>{notes.length}/150</span>
            </div>
            <textarea aria-label={t("notes")} value={notes} maxLength={150} placeholder={t("notePlaceholder")} onChange={(e) => setNotes(e.target.value.slice(0, 150))} rows={3} style={{ ...inputStyle, marginBottom: 22, resize: "none", fontFamily: "inherit", lineHeight: 1.5 }} />

            {error && <div role="alert" style={{ color: RED_TEXT, fontSize: 16, marginBottom: 14 }}>{t(error)}</div>}
            {/* Side by side when there is room; on narrow phones they stack, Save on top */}
            <div style={{ display: "flex", flexWrap: "wrap-reverse", gap: 12 }}>
              <button onClick={onClose} style={{ ...outlineBtn, flex: "1 1 140px" }}>{t("cancel")}</button>
              <button onClick={handleSave} disabled={!valid} style={{ ...primaryBtn, flex: "1 1 140px", padding: "12px 12px", lineHeight: 1.25, opacity: valid ? 1 : 0.5, cursor: valid ? "pointer" : "not-allowed" }}>{t("saveChanges")}</button>
            </div>
          </div>
        </div>
      </div>
      {/* Outside .montra-pop on purpose: its animation leaves a transform that would misplace this fixed overlay */}
      {showCal && <DatePickerModal value={date} onClose={() => setShowCal(false)} onSelect={setDate} />}
    </>
  );
}
