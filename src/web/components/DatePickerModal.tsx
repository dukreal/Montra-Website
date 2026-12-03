import { useId, useRef, useState } from "react";
import { MONTHS, sameDay } from "@/web/dates";
import { overlay, modalBox, btnReset, outlineBtn } from "@/web/styles";
import { TEXT, SUB, ACCENT, ACCENT_TEXT, aTint, ON_ACCENT } from "@/web/theme";
import { IcoChevLeft, IcoChevRight } from "@/web/icons";
import { useT } from "@/web/useT";
import { useDialog } from "@/web/useDialog";
import { useToday } from "@/web/hooks";

/* ─── DatePickerModal ────────────────────────────────────────────────────── */
/* Used by Add and Edit. Render it outside any element with a transform (e.g. .montra-pop),
   otherwise its fixed overlay is placed relative to that element. */
export function DatePickerModal({ value, onClose, onSelect }: { value: string; onClose: () => void; onSelect: (iso: string) => void }) {
  const { t } = useT();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialog(panel, onClose);
  const [y0, m0, d0] = value.split("-").map(Number);
  const selected = new Date(y0, m0 - 1, d0);
  const [view, setView] = useState({ year: y0, month: m0 - 1 });
  const today = useToday();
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
      <div ref={panel} className="montra-tz montra-tz-box" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} style={{ ...modalBox, width: 460, padding: 32, outline: "none" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <button className="montra-tap" onClick={() => shift(-1)} aria-label={t("prevMonth")} style={{ ...btnReset, padding: 8 }}><IcoChevLeft size={22} color={SUB} /></button>
          <span id={titleId} aria-live="polite" style={{ fontWeight: 800, color: TEXT, fontSize: 20 }}>{MONTHS[view.month]} {view.year}</span>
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