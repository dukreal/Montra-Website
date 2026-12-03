import { useState, useEffect, useCallback, useRef } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import logoUrl from "@/assets/images/logo.png";
import { loadSet, saveSet, saveTx, loadTx } from "@/web/storage";
import { btnReset, outlineBtn } from "@/web/styles";
import { PALETTES, BG, SURFACE, BORDER, TEXT, SUB, aTint, ACCENT, ACCENT_TEXT, CARD, TEXT_SCALE, accentTextFor, RED_TEXT, ON_ACCENT } from "@/web/theme";
import type { Tx, Settings, Tab, TxType } from "@/web/types";
import { EditModal } from "@/web/components/EditModal";
import { removePhotos, uploadPhotos } from "@/web/photos";
import type { PhotoChange } from "@/web/components/EditModal";
import { LoadErrorModal } from "@/web/components/LoadErrorModal";
import { Toast } from "@/web/components/Toast";
import { TxDetailModal } from "@/web/components/TxDetailModal";
import { useHomeCalendar } from "@/web/hooks";
import { t as translate } from "@/web/i18n";
import type { TKey } from "@/web/i18n";
import { LangContext } from "@/web/useT";
import { IcoHome, IcoPlus, IcoBarChart, IcoSearch, IcoUser, IcoSettings, IcoArrowLeft } from "@/web/icons";
import type { IP } from "@/web/icons";
import { AddTab } from "@/web/tabs/AddTab";
import { AnalyticsTab } from "@/web/tabs/AnalyticsTab";
import { HomeTab } from "@/web/tabs/HomeTab";
import { ProfileTab } from "@/web/tabs/ProfileTab";
import { SearchTab } from "@/web/tabs/SearchTab";
import { SettingsTab } from "@/web/tabs/SettingsTab";

/* Rows per request: Supabase's default "Max rows" (Project Settings → API) */
const PAGE_SIZE = 1000;
/* Safety stop so a server problem can never make the loader request pages forever */
const MAX_ROWS = 1_000_000;

/* Loads every transaction of a user from Supabase. Sets no React state, so it can run from an effect;
   failure is null on success, otherwise the error text ("" = the server gave no detail). */
async function fetchUserTransactions(userId: string): Promise<{ txs: Tx[]; failure: null } | { txs: null; failure: string }> {
  let failure: string | null = null;
  try {
    /* Supabase returns at most 1,000 rows per request, so load page by page until a page
       comes back short. The second sort on id keeps rows with the same time in a fixed order,
       so none is skipped or repeated between pages. A failed page fails the whole load:
       no half-loaded list that looks complete. */
    const rows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      if (error || !data) {
        failure = error?.message || ""; /* "" = no detail from the server; the dialog shows "Unknown error" */
        break;
      }
      rows.push(...data);
      if (data.length < PAGE_SIZE || from >= MAX_ROWS) break;
    }
    if (failure === null) {
      /* A row added on another device while paging can shift the pages by one: drop repeats */
      const seen = new Set<string>();
      const unique: Record<string, unknown>[] = [];
      for (const r of rows) {
        if (seen.has(r.id as string)) continue;
        seen.add(r.id as string);
        unique.push(r);
      }
      const mapped: Tx[] = unique.map((r: Record<string, unknown>) => ({
        id: r.id as string,
        amount: r.amount as number,
        type: r.type as TxType,
        parent_category: (r.parent_category as string) || "",
        sub_category: (r.sub_category as string) || "",
        notes: (r.notes as string) || "",
        created_at: r.created_at as string,
        is_edited: Boolean(r.is_edited),
        last_edited_at: r.last_edited_at as string | null,
        original_amount: r.original_amount as number | null,
        original_notes: r.original_notes as string | null,
        latitude: typeof r.latitude === "number" ? r.latitude : null,
        longitude: typeof r.longitude === "number" ? r.longitude : null,
        image_urls: Array.isArray(r.image_urls) ? (r.image_urls as unknown[]).filter((u): u is string => typeof u === "string" && u !== "") : null,
      }));
      return { txs: mapped, failure: null };
    }
  } catch (e) {
    failure = e instanceof Error ? e.message : "";
  }
  return { txs: null, failure: failure ?? "" };
}

/* ─── AppShell (authenticated) ───────────────────────────────────────────── */
export function AppShell({ user, onSignOut }: { user: User | null; onSignOut: () => void }) {
  /* Guests start with the list saved on this device; signed-in users load theirs from Supabase below */
  const [transactions, setTransactions] = useState<Tx[]>(() => (user ? [] : loadTx()));
  const [settings, setSettings] = useState<Settings>(loadSet);
  const [tab, setTab] = useState<Tab>("home");
  /* Where the phone Settings back arrow returns to (the tab Settings was opened from) */
  const [backTab, setBackTab] = useState<Tab>("profile");
  const openSettings = () => { setBackTab(tab); setTab("settings"); };
  const homeCal = useHomeCalendar();
  const [detailTx, setDetailTx] = useState<Tx | null>(null);
  const [editTx, setEditTx] = useState<Tx | null>(null);
  const [toast, setToast] = useState<{ msg: TKey; error: boolean; id: number } | null>(null);
  const toastId = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loadingTx, setLoadingTx] = useState(!!user);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showLoadError, setShowLoadError] = useState(false);

  const isGuest = !user;
  /* Stable id: the `user` object is a new copy each time the tab regains focus */
  const userId = user?.id;
  /* This component provides the language to the screens below it, so it translates its own text directly */
  const t = (key: TKey) => translate(settings.language, key);

  /* Persist settings */
  useEffect(() => { saveSet(settings); }, [settings]);

  /* Show toast helper */
  /* Messages are kept as translation keys, so they show in the current language */
  const showToast = useCallback((msg: TKey, error = false) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, error, id: ++toastId.current });
    toastTimer.current = setTimeout(() => setToast(null), error ? 5000 : 2500);
  }, []);

  /* ── Fetch transactions from Supabase (authenticated users) ── */
  const applyLoad = useCallback((result: Awaited<ReturnType<typeof fetchUserTransactions>>) => {
    let failure = result.failure;
    if (result.txs) {
      setTransactions(result.txs);
      try {
        saveTx(result.txs);
      } catch (e) {
        failure = e instanceof Error ? e.message : ""; /* e.g. this device's storage is full */
      }
    }
    if (failure !== null) {
      /* No silent fallback to old cached data: tell the user and let them retry */
      console.error("[Supabase fetch error]", failure || "Unknown error");
      setLoadError(failure);
      setShowLoadError(true);
    }
    setLoadingTx(false);
  }, []);
  /* Retry and Refresh: show the loading state again, then load */
  const fetchFromSupabase = useCallback(async () => {
    if (!userId) return;
    setLoadingTx(true);
    setLoadError(null);
    setShowLoadError(false);
    applyLoad(await fetchUserTransactions(userId));
  }, [userId, applyLoad]);

  /* When the account changes (sign in, sign out), reset the list during render instead of in an effect */
  const [listFor, setListFor] = useState(userId);
  if (listFor !== userId) {
    setListFor(userId);
    if (userId) {
      setLoadingTx(true);
      setLoadError(null);
      setShowLoadError(false);
    } else {
      setTransactions(loadTx());
    }
  }

  useEffect(() => {
    if (userId) void fetchUserTransactions(userId).then(applyLoad);
  }, [userId, applyLoad]);

  /* ── Add ── */
  const addTx = useCallback(async (tx: Tx, photos: readonly Blob[] = []) => {
    /* Optimistic */
    setTransactions((p) => [tx, ...p]);
    setTab("home");

    if (user) {
      /* Photos first, so the row is saved with their paths. A failed photo does not stop the save. */
      const { paths, failed } = photos.length ? await uploadPhotos(user.id, tx.id, photos) : { paths: [] as string[], failed: 0 };
      const { error } = await supabase.from("transactions").insert([{
        id: tx.id,
        user_id: user.id,
        amount: tx.amount,
        type: tx.type,
        parent_category: tx.parent_category,
        sub_category: tx.sub_category || null,
        notes: tx.notes || null,
        created_at: tx.created_at,
        latitude: tx.latitude ?? null,
        longitude: tx.longitude ?? null,
        image_urls: paths.length ? paths : null,
        is_edited: false,
      }]);
      if (error) {
        console.error("[Supabase insert error]", error);
        /* Not saved: take the row back out so the list never shows something that will vanish on reload */
        setTransactions((p) => p.filter((t) => t.id !== tx.id));
        removePhotos(paths);
        showToast("toastSaveFailed", true);
      } else {
        if (paths.length) setTransactions((p) => p.map((t) => (t.id === tx.id ? { ...t, image_urls: paths } : t)));
        showToast(failed ? "toastPhotosFailed" : "toastSaved", failed > 0);
      }
    } else {
      saveTx([tx, ...loadTx()]);
      showToast("toastSavedLocal");
    }
  }, [user, showToast]);

  /* ── Delete ── */
  const deleteTx = useCallback(async (id: string) => {
    const index = transactions.findIndex((t) => t.id === id);
    const removed = transactions[index];
    setTransactions((p) => p.filter((t) => t.id !== id));
    setDetailTx(null);
    if (user) {
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      if (error) {
        console.error("[Supabase delete error]", error);
        /* Not deleted on the server: put the row back where it was */
        if (removed) setTransactions((p) => (p.some((t) => t.id === id) ? p : [...p.slice(0, index), removed, ...p.slice(index)]));
        showToast("toastDeleteFailed", true);
      } else {
        removePhotos(removed?.image_urls);
        showToast("toastDeleted");
      }
    } else {
      saveTx(loadTx().filter((t) => t.id !== id));
      showToast("toastDeleted");
    }
  }, [user, showToast, transactions]);

  /* ── Update ── */
  const updateTx = useCallback(async (updated: Tx, photos: PhotoChange = { add: [], remove: [] }) => {
    const previous = transactions.find((t) => t.id === updated.id);
    setTransactions((p) => p.map((t) => (t.id === updated.id ? updated : t)));
    setEditTx(null);
    if (user) {
      /* New photos first; saved ones the user removed are deleted only after the save works */
      const { paths, failed } = photos.add.length ? await uploadPhotos(user.id, updated.id, photos.add) : { paths: [] as string[], failed: 0 };
      const images = [...(updated.image_urls ?? []), ...paths];
      const saved: Tx = { ...updated, image_urls: images.length ? images : null };
      const { error } = await supabase.from("transactions").update({
        image_urls: saved.image_urls,
        type: updated.type,
        parent_category: updated.parent_category,
        sub_category: updated.sub_category,
        created_at: updated.created_at,
        latitude: updated.latitude ?? null,
        longitude: updated.longitude ?? null,
        amount: updated.amount,
        notes: updated.notes,
        is_edited: true,
        last_edited_at: updated.last_edited_at,
        original_amount: updated.original_amount,
        original_notes: updated.original_notes,
      }).eq("id", updated.id);
      if (error) {
        console.error("[Supabase update error]", error);
        /* Not saved on the server: go back to the previous values */
        if (previous) setTransactions((p) => p.map((t) => (t.id === updated.id ? previous : t)));
        removePhotos(paths);
        showToast("toastUpdateFailed", true);
      } else {
        setTransactions((p) => p.map((t) => (t.id === updated.id ? saved : t)));
        removePhotos(photos.remove);
        showToast(failed ? "toastPhotosFailed" : "toastChangesSaved", failed > 0);
      }
    } else {
      /* Guest: keep the browser copy in step, otherwise the edit is lost on reload */
      saveTx(loadTx().map((t) => (t.id === updated.id ? updated : t)));
      showToast("toastChangesSaved");
    }
  }, [user, showToast, transactions]);

  /* ── Clear all ── */
  const clearAll = useCallback(async () => {
    if (user) {
      const { error } = await supabase.from("transactions").delete().eq("user_id", user.id);
      if (error) {
        console.error("[Supabase clear error]", error);
        showToast("toastClearFailed", true);
        return;
      }
      removePhotos(transactions.flatMap((t) => t.image_urls ?? []));
    }
    setTransactions([]);
    saveTx([]);
    showToast("toastCleared");
  }, [user, showToast, transactions]);

  const navItems: { id: Tab; label: string; Icon: React.FC<IP> }[] = [
    { id: "home", label: t("home"), Icon: IcoHome },
    { id: "add", label: t("add"), Icon: IcoPlus },
    { id: "analytics", label: t("analytics"), Icon: IcoBarChart },
    { id: "search", label: t("search"), Icon: IcoSearch },
    { id: "profile", label: t("profile"), Icon: IcoUser },
    { id: "settings", label: t("settings"), Icon: IcoSettings },
  ];

  /* Bottom tab bar button (phones). The tab Settings was opened from stays highlighted. */
  const barTab = (id: Tab, label: string, Icon: React.FC<IP>) => {
    const active = tab === id || (tab === "settings" && id === backTab);
    return (
      <button key={id} type="button" className="montra-tabbar-btn" onClick={() => setTab(id)} aria-current={active ? "page" : undefined}>
        <Icon size={24} color={active ? ACCENT_TEXT : SUB} />
        <span style={{ fontSize: 14, fontWeight: active ? 700 : 500, lineHeight: 1, color: active ? ACCENT_TEXT : SUB }}>{label}</span>
      </button>
    );
  };

  const avatar = user?.user_metadata?.avatar_url as string | undefined;
  const name = (user?.user_metadata?.full_name as string) || user?.email || "Guest";
  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  const themeVars = { ...PALETTES[settings.theme], "--accent": settings.accent, "--accent-text": accentTextFor(settings.accent, settings.theme) } as React.CSSProperties;

  return (
    <LangContext.Provider value={settings.language}>
      {/* --tz = Text Size. Set here so every part of the app can use it: the main area, the sidebar,
          the tab bar, messages and dialogs (also those rendered into this element from elsewhere). */}
      <div className="montra-shell" lang={settings.language === "filipino" ? "fil" : "en"} style={{ ...themeVars, "--tz": TEXT_SCALE[settings.textSize], display: "flex", background: BG, fontFamily: "Inter, sans-serif", overflow: "hidden" } as React.CSSProperties}>
        {/* Sidebar */}
        <nav className="montra-nav montra-tz" style={{ width: 268, background: SURFACE, borderRight: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
          {/* Logo */}
          <div style={{ padding: "22px 20px 18px", borderBottom: `1px solid ${BORDER}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <img src={logoUrl} alt="Montra" style={{ width: 56, height: 56, objectFit: "contain", flexShrink: 0 }} />
              <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span style={{ fontWeight: 800, fontSize: 22, color: TEXT, lineHeight: 1.1 }}>Montra</span>
                <span style={{ fontSize: 14, color: SUB }}>{t("webEdition")}</span>
              </div>
            </div>
          </div>

          {/* Nav */}
          <div style={{ flex: 1, padding: "12px 10px", display: "flex", flexDirection: "column", gap: 2 }}>
            {navItems.map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button key={id} onClick={() => setTab(id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 11,
                    padding: "13px 16px", borderRadius: 12,
                    background: active ? aTint(14) : "transparent",
                    border: "none", cursor: "pointer", width: "100%", textAlign: "left",
                    color: active ? ACCENT_TEXT : SUB,
                    fontWeight: active ? 700 : 500, fontSize: 16, transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "#ffffff08"; }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
                >
                  <Icon size={20} color={active ? ACCENT_TEXT : SUB} />
                  <span className="montra-nav-label">{label}</span>
                </button>
              );
            })}
          </div>

          {/* User + sign-out */}
          <div style={{ padding: "12px 10px", borderTop: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", gap: 6 }}>
            {/* User card */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12, background: CARD }}>
              {avatar ? (
                <img src={avatar} alt={name} style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
              ) : (
                <div style={{ width: 30, height: 30, borderRadius: "50%", background: aTint(19), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <span style={{ fontSize: 14, fontWeight: 800, color: ACCENT_TEXT }}>{isGuest ? "G" : initials}</span>
                </div>
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: TEXT, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{isGuest ? t("guest") : name.split(" ")[0]}</div>
                <div style={{ fontSize: 14, color: isGuest ? RED_TEXT : ACCENT_TEXT }}>{isGuest ? t("notSignedIn") : t("syncedToAccount")}</div>
              </div>
            </div>

            {/* Sign out / Sign in */}
            {isGuest ? (
              <button onClick={onSignOut} style={{ ...btnReset, width: "100%", padding: "9px 12px", borderRadius: 10, fontSize: 16, color: ACCENT_TEXT, fontWeight: 600, gap: 8, justifyContent: "flex-start" }}>
                {t("signIn")}
              </button>
            ) : (
              <button onClick={onSignOut} style={{ ...btnReset, width: "100%", padding: "9px 12px", borderRadius: 10, fontSize: 16, color: SUB, fontWeight: 500, gap: 8, justifyContent: "flex-start" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = RED_TEXT; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = SUB; }}
              >
                {t("signOut")}
              </button>
            )}

            <a href="#/" style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", borderRadius: 10, textDecoration: "none", color: SUB, fontSize: 16, fontWeight: 500 }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = TEXT; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = SUB; }}
            >
              <IcoArrowLeft size={14} />
              {t("backToSite")}
            </a>
          </div>
        </nav>

        {/* Main */}
        <main className="montra-main montra-tz" style={{ flex: 1, overflow: "auto", padding: "44px 56px 56px", position: "relative" }}>
          {loadingTx ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 16, color: SUB }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", border: `3px solid ${BORDER}`, borderTopColor: ACCENT, animation: "spin 0.8s linear infinite" }} />
              <span style={{ fontSize: 16 }}>{t("loadingTx")}</span>
            </div>
          ) : (
            <div key={tab} className="montra-tab" style={{ maxWidth: 1360, margin: "0 auto", width: "100%" }}>
               {/* "" means the server gave no detail, which is still an error */}
               {loadError !== null && !showLoadError && (
                <div role="alert" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginBottom: 20, padding: "12px 16px", borderRadius: 14, background: "#FF6B6B14", border: "1px solid #FF6B6B40" }}>
                  <span style={{ flex: 1, minWidth: 200, color: TEXT, fontSize: 16, lineHeight: 1.4 }}>{t("loadErrorBar")}</span>
                  <button onClick={fetchFromSupabase} style={{ ...outlineBtn, flex: "none", padding: "8px 18px" }}>{t("retry")}</button>
                </div>
              )}
              {tab === "home" && <HomeTab txs={transactions} currency={settings.currency} onTxClick={setDetailTx} cal={homeCal} onOpenSettings={openSettings} showDots={settings.transactionDots} />}
              {tab === "add" && <AddTab onAdd={addTx} customDate={settings.customDate} photosEnabled={!!user} />}
              {tab === "analytics" && <AnalyticsTab txs={transactions} currency={settings.currency} />}
              {tab === "search" && <SearchTab txs={transactions} currency={settings.currency} onTxClick={setDetailTx} showDots={settings.transactionDots} />}
              {tab === "profile" && (
                <ProfileTab
                  txs={transactions} settings={settings} onSave={setSettings}
                  user={user} isGuest={isGuest} onSignOut={onSignOut}
                  onOpenSettings={openSettings}
                />
              )}
              {tab === "settings" && (
                <SettingsTab
                  settings={settings} onSave={setSettings}
                  onClear={clearAll}
                  txCount={transactions.length}
                  user={user}
                  onRefresh={fetchFromSupabase}
                  onBack={() => setTab(backTab)}
                />
              )}
            </div>
          )}
        </main>

        {/* Bottom tab bar: shown instead of the sidebar under 860px */}
        <nav className="montra-tabbar montra-tz" aria-label={t("mainNavigation")} style={{ background: SURFACE, borderTop: `1px solid ${BORDER}` }}>
          {barTab("home", t("home"), IcoHome)}
          {barTab("search", t("search"), IcoSearch)}
          <button type="button" className="montra-tabbar-add" aria-label={t("addTransactionLabel")} aria-current={tab === "add" ? "page" : undefined}
            onClick={() => setTab("add")} style={{ background: ACCENT }}>
            <IcoPlus size={30} color={ON_ACCENT} />
          </button>
          {barTab("analytics", t("analytics"), IcoBarChart)}
          {barTab("profile", t("profile"), IcoUser)}
        </nav>

        {showLoadError && (
          <LoadErrorModal detail={loadError} onRetry={fetchFromSupabase} onClose={() => setShowLoadError(false)} />
        )}
        {detailTx && (
          <TxDetailModal
            tx={detailTx} currency={settings.currency}
            onClose={() => setDetailTx(null)}
            onDelete={deleteTx}
            onEdit={(tx) => { setEditTx(tx); setDetailTx(null); }}
          />
        )}
        {editTx && (
          <EditModal
            tx={editTx} currency={settings.currency} customDate={settings.customDate} photosEnabled={!!user}
            onClose={() => setEditTx(null)}
            onSave={updateTx}
          />
        )}
        {toast && <Toast message={t(toast.msg)} error={toast.error} />}
        {/* For screen readers: announcers that are always on the page, so every message is read out
            (a region created together with its message is often missed). Saves are read politely,
            errors at once. A new key per message makes the same message twice in a row read twice.
            The visual toast above is hidden from screen readers so nothing is read twice. */}
        <div className="montra-sr" role="status" aria-live="polite" aria-atomic="true">
          {toast && !toast.error && <span key={toast.id}>{t(toast.msg)}</span>}
        </div>
        <div className="montra-sr" role="alert" aria-atomic="true">
          {toast?.error && <span key={toast.id}>{t(toast.msg)}</span>}
        </div>
      </div>
    </LangContext.Provider>
  );
}
