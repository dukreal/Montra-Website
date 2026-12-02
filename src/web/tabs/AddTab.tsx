import { useState } from "react";
import { IoArrowDownCircle, IoArrowUpCircle } from "react-icons/io5";
import { CATS } from "@/web/categories";
import { MONTHS, sameDay, todayISO } from "@/web/dates";
import { fieldLabel, inputStyle, primaryBtn, overlay, modalBox, btnReset, outlineBtn } from "@/web/styles";
import { TEXT, CARD, CARD2, BORDER, RED, GREEN, SUB, ACCENT, ACCENT_TEXT, aTint, ON_ACCENT, RED_TEXT, GREEN_TEXT } from "@/web/theme";
import type { Tx, TxType } from "@/web/types";
import { CatIcon, IcoPlus, IcoGrid, IcoChevLeft, IcoChevRight } from "@/web/icons";
import type { TKey } from "@/web/i18n";
import { useT } from "@/web/useT";

/* ─── AddTab ─────────────────────────────────────────────────────────────── */
export function AddTab({ onAdd, customDate }: { onAdd: (tx: Tx) => void; customDate: boolean }) {
  const { t } = useT();
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [parentCat, setParentCat] = useState("");
  const [subCat, setSubCat] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(todayISO);
  const [showCal, setShowCal] = useState(false);
  /* The error is kept as a translation key, so it follows a language change while it is showing */
  const [error, setError] = useState<TKey | "">("");

  const cats = CATS[type];
  const parentObj = cats.find((c) => c.name === parentCat);
  const isExp = type === "expense";

  const reset = () => {
    setAmount(""); setParentCat(""); setSubCat(""); setNotes("");
    setDate(todayISO()); setError("");
  };

  const handleSubmit = () => {
    const n = parseFloat(amount);
    if (!n || n <= 0) { setError("errAmount"); return; }
    if (!parentCat) { setError("errCategory"); return; }
    if (parentObj && parentObj.subs.length > 0 && !subCat) { setError("errSubcategory"); return; }
    /* With "Custom Date" off in Settings, a new transaction is always dated today */
    const [yyyy, mm, dd] = (customDate ? date : todayISO()).split("-").map(Number);
    const now = new Date();
    const created = new Date(yyyy, mm - 1, dd, now.getHours(), now.getMinutes(), now.getSeconds());
    onAdd({
      id: crypto.randomUUID(),
      amount: n, type,
      parent_category: parentCat,
      sub_category: subCat,
      notes,
      created_at: created.toISOString(),
    });
    reset();
  };

  return (
    <div className="montra-add" style={{ maxWidth: 600, margin: "0 auto" }}>
      <h2 className="montra-add-title" style={{ color: TEXT, fontSize: 28, fontWeight: 800, marginBottom: 28, marginTop: 0 }}>{t("addTransaction")}</h2>

      <div className="montra-amtcard">
      {/* Type toggle */}
      <div className="montra-typebar" style={{ display: "flex", background: CARD, borderRadius: 14, padding: 4, marginBottom: 24, border: `1px solid ${BORDER}` }}>
        {(["expense", "income"] as TxType[]).map((tt) => {
          const active = type === tt;
          const clr = tt === "expense" ? RED : GREEN;
          const clrText = tt === "expense" ? RED_TEXT : GREEN_TEXT;
          return (
            <button key={tt} onClick={() => { setType(tt); setParentCat(""); setSubCat(""); setError(""); }}
              style={{
                flex: 1, padding: "11px", borderRadius: 10,
                background: active ? `${clr}1a` : "transparent",
                border: active ? `1px solid ${clr}55` : "1px solid transparent",
                color: active ? clrText : SUB,
                fontWeight: 700, fontSize: 16, cursor: "pointer", transition: "all 0.18s",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              }}
            >
              {tt === "expense"
                ? <IoArrowDownCircle size={17} color={active ? RED_TEXT : SUB} />
                : <IoArrowUpCircle size={17} color={active ? GREEN_TEXT : SUB} />}
              {tt === "expense" ? t("expense") : t("income")}
            </button>
          );
        })}
      </div>

      {/* Amount */}
      <div className="montra-amount" style={{ marginBottom: 22 }}>
        <label style={fieldLabel}>{t("amountLabel")} <span style={{ color: RED_TEXT }}>*</span></label>
        <div style={{ position: "relative" }}>
          <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: amount ? (isExp ? RED_TEXT : GREEN_TEXT) : SUB, fontSize: 28, fontWeight: 700, pointerEvents: "none" }}>
            {/* We'll rely on the select for currency - show ₱ as default indicator */}
            ₱
          </span>
          <input
            key={type}
            type="number"
            placeholder="0.00" aria-label={t("amount")}
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setError(""); }}
            style={{
              width: "100%", background: CARD, borderRadius: 14,
              border: `2px solid ${amount ? (isExp ? `${RED}88` : `${GREEN}88`) : BORDER}`,
              padding: "18px 18px 18px 44px",
              color: isExp ? RED_TEXT : GREEN_TEXT, caretColor: isExp ? RED : GREEN, outlineColor: isExp ? RED_TEXT : GREEN_TEXT, outlineOffset: 0, fontSize: 34, fontWeight: 800,
              boxSizing: "border-box" as const, transition: "border-color 0.2s",
            }}
          />
        </div>
      </div>

      </div>

      {/* Parent Category */}
      <div className="montra-add-cat" style={{ marginBottom: 20 }}>
        <label style={fieldLabel}>{t("categoryLabel")} <span style={{ color: RED_TEXT }}>*</span></label>
        <div className="montra-cat-card">
        {/* Phone header: shows the chosen category, like the mobile app */}
        <div className="montra-cat-head">
          <span style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: parentObj ? `${parentObj.color}20` : CARD2 }}>
            {parentObj ? <CatIcon name={parentObj.icon} color={parentObj.color} size={24} /> : <IcoGrid size={22} color={SUB} />}
          </span>
          <span style={{ minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 16, fontWeight: 700, color: parentObj ? TEXT : SUB }}>{parentObj ? parentObj.name : t("noCategorySelected")}</span>
            <span style={{ display: "block", fontSize: 14, color: SUB }}>{subCat || (parentObj ? t("selectSubBelow") : t("pleaseSelectBelow"))}</span>
          </span>
        </div>
        <div className="montra-cats" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
          {cats.map((cat) => (
            <button
              key={cat.name}
              onClick={() => { setParentCat(cat.name); setSubCat(""); setError(""); }}
              style={{
                display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                padding: "12px 6px", borderRadius: 13, cursor: "pointer",
                background: parentCat === cat.name ? `${cat.color}1e` : CARD,
                border: `1px solid ${parentCat === cat.name ? cat.color : BORDER}`,
                transition: "all 0.15s",
              }}
            >
              <CatIcon name={cat.icon} color={cat.color} size={22} />
              <span style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: TEXT, fontWeight: 600, textAlign: "center", lineHeight: 1.3 }}>
                {cat.name.split(" & ")[0]}
              </span>
            </button>
          ))}
          {/* Placeholder for custom categories — see README "Planned features → Custom categories" */}
          <button type="button" disabled aria-disabled title={t("customCatsSoon")}
            style={{
              display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
              padding: "12px 6px", borderRadius: 13, background: "transparent",
              border: `1px dashed ${BORDER}`, cursor: "not-allowed", opacity: 0.6,
            }}
          >
            <IcoPlus size={22} color={SUB} />
            <span style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: 14, color: SUB, fontWeight: 600, textAlign: "center", lineHeight: 1.3 }}>
              {t("newCategory")}
              <span style={{ fontSize: 14 }}>{t("soon")}</span>
            </span>
          </button>
        </div>
        </div>
      </div>

      {/* Sub Category */}
      {parentObj && (
        <div className="montra-add-sub" style={{ marginBottom: 20 }}>
          <label style={fieldLabel}>{t("subcategoryLabel")} <span style={{ color: RED_TEXT }}>*</span></label>
          <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 8 }}>
            {parentObj.subs.map((sub) => (
              <button key={sub} onClick={() => { setSubCat(sub); setError(""); }}
                style={{
                  padding: "7px 14px", borderRadius: 100,
                  background: subCat === sub ? `${parentObj.color}20` : CARD,
                  border: `1px solid ${subCat === sub ? parentObj.color : BORDER}`,
                  color: subCat === sub ? TEXT : SUB,
                  fontSize: 16, fontWeight: 600, cursor: "pointer", transition: "all 0.15s",
                }}
              >{sub}</button>
            ))}
            {/* Placeholder for custom subcategories — see README "Planned features → Custom subcategories" */}
            <button type="button" disabled aria-disabled title={t("customSubsSoon")}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "7px 14px", borderRadius: 100, background: "transparent",
                border: `1px dashed ${BORDER}`, color: SUB, fontSize: 16, fontWeight: 600,
                cursor: "not-allowed", opacity: 0.6,
              }}
            >
              <IcoPlus size={14} /> {t("addChip")}
              <span style={{ fontSize: 14, fontWeight: 600 }}>{t("soon")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="montra-add-notes" style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <label style={fieldLabel}>{t("notesLabel")}</label>
          <span style={{ fontSize: 14, color: notes.length >= 150 ? RED_TEXT : SUB, fontWeight: 600 }}>{notes.length}/150</span>
        </div>
        <textarea aria-label={t("notes")} placeholder={t("notePlaceholder")} value={notes} maxLength={150} onChange={(e) => setNotes(e.target.value.slice(0, 150))} rows={2}
          style={{ ...inputStyle, resize: "none" as const, fontFamily: "inherit" }}
        />
      </div>

      {/* Date */}
      <div className="montra-add-date" hidden={!customDate} style={{ marginBottom: 28 }}>
        <label style={fieldLabel}>{t("dateLabel")}</label>
        <button type="button" onClick={() => setShowCal(true)}
          style={{ ...inputStyle, textAlign: "left", cursor: "pointer" }}>
          {(() => { const [yy, mm, dd] = date.split("-").map(Number); return `${MONTHS[mm - 1]} ${dd}, ${yy}`; })()}
        </button>
        {showCal && <DatePickerModal value={date} onClose={() => setShowCal(false)} onSelect={setDate} />}
      </div>

      <div className="montra-add-foot">
        {error && <div style={{ color: RED_TEXT, fontSize: 16, marginBottom: 14 }}>{t(error)}</div>}

        <button onClick={handleSubmit} style={{ ...primaryBtn, width: "100%", fontSize: 16, padding: "16px" }}>
          {t("saveTransaction")}
        </button>
      </div>
    </div>
  );
}

/* ─── DatePickerModal ────────────────────────────────────────────────────── */
function DatePickerModal({ value, onClose, onSelect }: { value: string; onClose: () => void; onSelect: (iso: string) => void }) {
  const { t } = useT();
  const [y0, m0, d0] = value.split("-").map(Number);
  const selected = new Date(y0, m0 - 1, d0);
  const [view, setView] = useState({ year: y0, month: m0 - 1 });
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const firstDay = new Date(view.year, view.month, 1).getDay();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const atCurrentMonth = view.year === today.getFullYear() && view.month === today.getMonth();
  const shift = (n: number) => setView((v) => {
    const d = new Date(v.year, v.month + n, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const pick = (d: Date) => {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    onSelect(iso);
    onClose();
  };
  return (
    <div style={overlay} onClick={onClose}>
      <div style={{ ...modalBox, width: 460, padding: 32 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <button className="montra-tap" onClick={() => shift(-1)} aria-label={t("prevMonth")} style={{ ...btnReset, padding: 8 }}><IcoChevLeft size={22} color={SUB} /></button>
          <span style={{ fontWeight: 800, color: TEXT, fontSize: 20 }}>{MONTHS[view.month]} {view.year}</span>
          <button className="montra-tap" onClick={() => !atCurrentMonth && shift(1)} aria-label={t("nextMonth")} disabled={atCurrentMonth} style={{ ...btnReset, padding: 8, opacity: atCurrentMonth ? 0.25 : 1, cursor: atCurrentMonth ? "not-allowed" : "pointer" }}>
            <IcoChevRight size={22} color={SUB} />
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 10 }}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} style={{ textAlign: "center", fontSize: 14, color: SUB, fontWeight: 700, paddingBottom: 4, letterSpacing: "0.04em" }}>{d}</div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
          {cells.map((day, i) => {
            if (!day) return <div key={i} />;
            const date = new Date(view.year, view.month, day);
            const future = date > todayStart;
            const isSel = sameDay(date, selected);
            const isToday = sameDay(date, today);
            return (
              <button key={i} disabled={future} onClick={() => pick(date)} style={{
                aspectRatio: "1", borderRadius: 12, padding: 0, fontSize: 16,
                fontWeight: isSel || isToday ? 700 : 500,
                background: isSel ? ACCENT : isToday ? aTint(9) : "transparent",
                border: isToday && !isSel ? `1px solid ${aTint(33)}` : "none",
                color: isSel ? ON_ACCENT : isToday ? ACCENT_TEXT : TEXT,
                opacity: future ? 0.25 : 1, cursor: future ? "not-allowed" : "pointer",
              }}>{day}</button>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 26 }}>
          <button onClick={() => pick(todayStart)} style={{ ...outlineBtn, padding: 14, fontSize: 15 }}>{t("today")}</button>
          <button onClick={onClose} style={{ ...outlineBtn, padding: 14, fontSize: 15 }}>{t("cancel")}</button>
        </div>
      </div>
    </div>
  );
}