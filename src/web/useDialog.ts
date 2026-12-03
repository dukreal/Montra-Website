import { useEffect, useRef, type RefObject } from "react";

/* ─── useDialog ──────────────────────────────────────────────────────────── */
/* Keyboard behaviour shared by every dialog, sheet and pop-up panel:
   - focus moves into the panel when it opens (the panel itself, so phones don't pop up a keyboard)
   - Tab and Shift+Tab stay inside the panel
   - Escape closes it
   - focus goes back to whatever was focused before (usually the button that opened it)
   Dialogs can open on top of each other (Edit → Pick on Map, Edit → date picker): only the
   top one reacts to the keyboard. A key the panel already handled itself (e.preventDefault(),
   e.g. Escape closing a search list first) is left alone.
   The panel element needs tabIndex={-1}. `active` is for panels that stay mounted while hidden. */

const stack: symbol[] = [];

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const focusables = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0 && !el.closest("[hidden], [aria-hidden='true']"));

export function useDialog(ref: RefObject<HTMLElement | null>, onClose: () => void, active = true) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    if (!active) return;
    const id = Symbol("dialog");
    stack.push(id);
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = ref.current;
    const focusIn = () => { if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true }); };
    focusIn();
    /* A panel that fades in (still visibility: hidden right now) cannot take focus yet: try again */
    const retry = setTimeout(focusIn, 60);

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id || e.defaultPrevented) return;
      const root = ref.current;
      if (!root) return;
      if (e.key === "Escape") { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const items = focusables(root);
      if (!items.length) { e.preventDefault(); root.focus(); return; }
      const first = items[0], last = items[items.length - 1];
      const at = document.activeElement;
      const outside = !root.contains(at) || at === root;
      if (e.shiftKey && (at === first || outside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || outside)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(retry);
      document.removeEventListener("keydown", onKey);
      const i = stack.indexOf(id);
      if (i >= 0) stack.splice(i, 1);
      /* Give focus back, unless something else already took it (e.g. a newly opened dialog) */
      if (before?.isConnected && (document.activeElement === document.body || panel?.contains(document.activeElement) || !document.activeElement)) {
        before.focus({ preventScroll: true });
      }
    };
  }, [active, ref]);
}
