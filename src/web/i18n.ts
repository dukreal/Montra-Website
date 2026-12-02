import type { Language } from "@/web/types";

/* ─── Translations ───────────────────────────────────────────────────────── */
/* Same idea as the mobile app's t(language, key). English is the source of truth: every key lives here first.
   The Filipino table is typed Record<Key, string>, so the project does not compile if a Filipino text is missing.
   {name} placeholders are filled by t(). Where the text matches the mobile app, the Filipino wording is copied from it. */
const english = {
  // Navigation and app shell
  home: "Home",
  add: "Add",
  analytics: "Analytics",
  search: "Search",
  profile: "Profile",
  settings: "Settings",
  webEdition: "Web Edition",
  guest: "Guest",
  notSignedIn: "Not signed in",
  syncedToAccount: "Synced to your account",
  signIn: "Sign in",
  signOut: "Sign out",
  backToSite: "Back to site",
  mainNavigation: "Main navigation",
  addTransactionLabel: "Add transaction",

  // Profile
  guestUser: "Guest User",
  user: "User",
  localOnly: "Local only",
  cloudSynced: "Cloud synced",
  income: "Income",
  spent: "Spent",
  balance: "Balance",
  currency: "Currency",
  currencyHint: "Symbol shown next to amounts",
  signInWithGoogle: "Sign in with Google",
  signInHint: "Syncs with your account. Guest transactions here are not moved.",
  prefsSupport: "Preferences & Support",
  prefsSupportSub: "Theme, language, data & more",
  appFooter: "Montra · v{v}",

  // Settings: sections
  appearance: "Appearance",
  advanced: "Advanced",
  language: "Language",
  account: "Account",
  data: "Data",
  about: "About",
  back: "Back",
  appearanceSub: "Customize how Montra looks on your device.",
  advancedSub: "Optional behavior when adding and viewing transactions.",
  languageSub: "Choose your preferred display language.",
  currencySub: "Choose the symbol displayed next to amounts.",
  accountSub: "Manage your Montra account and sync settings.",
  dataSubCloud: "Your transactions are saved to your Montra account.",
  dataSubLocal: "Your transactions are stored in this browser only.",
  aboutSub: "Montra — a simple personal finance tracker.",

  // Settings: appearance
  theme: "Theme",
  themeMode: "Theme Mode",
  light: "Light",
  dark: "Dark",
  accentColor: "Accent Color",
  colorTheme: "Color Theme",
  textSize: "Text Size",
  sizeSmall: "Small",
  sizeMedium: "Medium",
  sizeLarge: "Large",
  accentGreen: "Green",
  accentBlue: "Blue",
  accentOrange: "Orange",
  accentRose: "Rose",
  groupThemeMode: "Theme mode",
  groupColorTheme: "Color theme",
  groupTextSize: "Text size",

  // Settings: advanced
  customDate: "Custom Date",
  customDateSub: "Pick any past date when adding",
  transactionDots: "Transaction Dots",
  transactionDotsSub: "Show dots on dates with transactions",

  // Settings: language and currency
  english: "English",
  filipino: "Filipino",
  countryUS: "United States",
  countryPH: "Philippines",
  comingSoon: "Coming soon",
  curPHP: "Philippine Peso (PHP)",
  curUSD: "US Dollar (USD)",
  curEUR: "Euro (EUR)",

  // Settings: account, data, about
  signedIn: "Signed in",
  syncNow: "Sync now",
  storedTransactions: "Stored transactions",
  dataNoteCloud: "Synced to your account. A copy is also kept in this browser.",
  dataNoteGuest: "Guest data lives in this browser only. Nothing is sent to any server.",
  dataNotePhone: "Saved in this browser only. Nothing is sent to any server.",
  dangerZone: "Danger zone",
  dangerCloud: "This permanently deletes all {count} {tx} from your Montra account. If you also use the Montra mobile app, they will be deleted there too. This cannot be undone.",
  dangerLocal: "This permanently deletes all {count} {tx} stored in this browser. This cannot be undone.",
  txOne: "transaction",
  txMany: "transactions",
  clearAllData: "Clear All Data",
  cancel: "Cancel",
  deleting: "Deleting…",
  yesDeleteEverything: "Yes, delete everything",
  yesDeleteAll: "Yes, delete all",
  montraWeb: "Montra Web",
  aboutVersion: "Version {v} · Built with React + Supabase",
  aboutBody: "Track your income and expenses with a clean, fast interface. Guest mode keeps data in your browser; when you sign in, it syncs to your account.",

  // Home
  netBalance: "Net balance",
  expense: "Expense",
  expenses: "Expenses",
  allOfMonth: "All of {month}",
  showAll: "Show all ×",
  noTransactions: "No transactions",
  emptyHintDesk: "Use the Add tab to record one.",
  emptyHintPhone: "Tap + to record one.",
  pickADay: "Pick a day",
  uncategorized: "Uncategorized",

  // Calendars and the date sheet (month and weekday names stay English)
  prevMonth: "Previous month",
  nextMonth: "Next month",
  prevYear: "Previous year",
  nextYear: "Next year",
  modeDay: "Day",
  modeRange: "Range",
  selectionMode: "Selection mode",
  pickStartDate: "Pick a start date",
  pickEndDate: "Now pick an end date",
  selectDate: "Select Date",
  done: "Done",
  today: "Today",

  // Add
  addTransaction: "Add Transaction",
  amountLabel: "AMOUNT",
  amount: "Amount",
  categoryLabel: "CATEGORY",
  subcategoryLabel: "SUBCATEGORY",
  noCategorySelected: "No category selected",
  selectSubBelow: "Select a subcategory below",
  pleaseSelectBelow: "Please select below",
  newCategory: "New category",
  soon: "Soon",
  customCatsSoon: "Custom categories are coming soon",
  customSubsSoon: "Custom subcategories are coming soon",
  addChip: "Add",
  notesLabel: "NOTES (optional)",
  notes: "Notes",
  notePlaceholder: "Add a note...",
  dateLabel: "DATE",
  saveTransaction: "Save Transaction",
  errAmount: "Enter a valid amount.",
  errCategory: "Select a category.",
  errSubcategory: "Select a subcategory.",
};

export type TKey = keyof typeof english;

const filipino: Record<TKey, string> = {
  // Navigation and app shell (the mobile app keeps Home, Add, Search, Analytics and Profile in English)
  home: "Home",
  add: "Add",
  analytics: "Analytics",
  search: "Search",
  profile: "Profile",
  settings: "Mga Setting",
  webEdition: "Web Edition",
  guest: "Bisita",
  notSignedIn: "Hindi naka-sign in",
  syncedToAccount: "Naka-sync sa iyong account",
  signIn: "Mag-sign in",
  signOut: "Mag-sign out",
  backToSite: "Bumalik sa site",
  mainNavigation: "Pangunahing nabigasyon",
  addTransactionLabel: "Magdagdag ng transaksyon",

  // Profile
  guestUser: "Bisita",
  user: "User",
  localOnly: "Lokal lamang",
  cloudSynced: "Naka-sync sa cloud",
  income: "Kita",
  spent: "Gastos",
  balance: "Balanse",
  currency: "Pera",
  currencyHint: "Simbolong ipinapakita sa tabi ng halaga",
  signInWithGoogle: "Mag-sign in gamit ang Google",
  signInHint: "Nagsi-sync sa iyong account. Hindi inililipat dito ang mga transaksyon ng bisita.",
  prefsSupport: "Mga Kagustuhan at Suporta",
  prefsSupportSub: "Tema, wika, data at iba pa",
  appFooter: "Montra · v{v}",

  // Settings: sections
  appearance: "Hitsura",
  advanced: "Advanced",
  language: "Wika",
  account: "Account",
  data: "Data",
  about: "Tungkol Sa App",
  back: "Bumalik",
  appearanceSub: "I-customize ang hitsura ng Montra sa iyong device.",
  advancedSub: "Mga opsyonal na gawi sa pagdaragdag at pagtingin ng mga transaksyon.",
  languageSub: "Piliin ang gusto mong wika ng display.",
  currencySub: "Piliin ang simbolong ipinapakita sa tabi ng halaga.",
  accountSub: "Pamahalaan ang iyong Montra account at mga setting ng sync.",
  dataSubCloud: "Naka-save sa iyong Montra account ang iyong mga transaksyon.",
  dataSubLocal: "Sa browser na ito lamang naka-store ang iyong mga transaksyon.",
  aboutSub: "Montra — isang simpleng personal finance tracker.",

  // Settings: appearance
  theme: "Tema",
  themeMode: "Mode ng Tema",
  light: "Maliwanag",
  dark: "Madilim",
  accentColor: "Kulay ng Accent",
  colorTheme: "Kulay ng Tema",
  textSize: "Laki ng Teksto",
  sizeSmall: "Maliit",
  sizeMedium: "Katamtaman",
  sizeLarge: "Malaki",
  accentGreen: "Berde",
  accentBlue: "Asul",
  accentOrange: "Kahel",
  accentRose: "Rosas",
  groupThemeMode: "Mode ng tema",
  groupColorTheme: "Kulay ng tema",
  groupTextSize: "Laki ng teksto",

  // Settings: advanced (from the mobile app)
  customDate: "Custom na Petsa",
  customDateSub: "Pumili ng sariling petsa",
  transactionDots: "Mga Tuldok ng Transaksyon",
  transactionDotsSub: "Tuldok sa may transaksyon",

  // Settings: language and currency
  english: "English",
  filipino: "Filipino",
  countryUS: "Estados Unidos",
  countryPH: "Pilipinas",
  comingSoon: "Malapit na",
  curPHP: "Piso ng Pilipinas (PHP)",
  curUSD: "Dolyar ng US (USD)",
  curEUR: "Euro (EUR)",

  // Settings: account, data, about
  signedIn: "Naka-sign in",
  syncNow: "I-sync ngayon",
  storedTransactions: "Mga naka-store na transaksyon",
  dataNoteCloud: "Naka-sync sa iyong account. May kopya rin sa browser na ito.",
  dataNoteGuest: "Sa browser na ito lamang ang data ng bisita. Walang ipinapadala sa anumang server.",
  dataNotePhone: "Naka-save sa browser na ito lamang. Walang ipinapadala sa anumang server.",
  dangerZone: "Mapanganib na bahagi",
  dangerCloud: "Permanenteng buburahin nito ang lahat ng {count} {tx} mula sa iyong Montra account. Kung ginagamit mo rin ang Montra mobile app, mabubura rin ang mga ito roon. Hindi na ito maibabalik.",
  dangerLocal: "Permanenteng buburahin nito ang lahat ng {count} {tx} na naka-store sa browser na ito. Hindi na ito maibabalik.",
  txOne: "transaksyon",
  txMany: "transaksyon",
  clearAllData: "Burahin ang Lahat ng Data",
  cancel: "Kansela",
  deleting: "Binubura…",
  yesDeleteEverything: "Oo, burahin ang lahat",
  yesDeleteAll: "Oo, burahin ang lahat",
  montraWeb: "Montra Web",
  aboutVersion: "Bersyon {v} · Gawa gamit ang React + Supabase",
  aboutBody: "Subaybayan ang iyong kita at gastos sa malinis at mabilis na interface. Sa guest mode, nasa browser mo ang data; kapag nag-sign in ka, nagsi-sync ito sa iyong account.",

  // Home
  netBalance: "Netong balanse",
  expense: "Gastos",
  expenses: "Gastos",
  allOfMonth: "Lahat ng {month}",
  showAll: "Ipakita lahat ×",
  noTransactions: "Walang transaksyon",
  emptyHintDesk: "Gamitin ang Add tab para magtala.",
  emptyHintPhone: "Pindutin ang + para magtala.",
  pickADay: "Pumili ng araw",
  uncategorized: "Walang kategorya",

  // Calendars and the date sheet (month and weekday names stay English)
  prevMonth: "Nakaraang buwan",
  nextMonth: "Susunod na buwan",
  prevYear: "Nakaraang taon",
  nextYear: "Susunod na taon",
  modeDay: "Araw",
  modeRange: "Saklaw",
  selectionMode: "Paraan ng pagpili",
  pickStartDate: "Pumili ng unang petsa",
  pickEndDate: "Pumili na ng huling petsa",
  selectDate: "Pumili ng Petsa",
  done: "Tapos",
  today: "Ngayon",

  // Add
  addTransaction: "Magdagdag ng Transaksyon",
  amountLabel: "HALAGA",
  amount: "Halaga",
  categoryLabel: "KATEGORYA",
  subcategoryLabel: "SUBKATEGORYA",
  noCategorySelected: "Walang napiling kategorya",
  selectSubBelow: "Pumili ng subkategorya sa ibaba",
  pleaseSelectBelow: "Pumili sa ibaba",
  newCategory: "Bagong kategorya",
  soon: "Malapit na",
  customCatsSoon: "Malapit na ang sariling mga kategorya",
  customSubsSoon: "Malapit na ang sariling mga subkategorya",
  addChip: "Magdagdag",
  notesLabel: "TALA (opsyonal)",
  notes: "Tala",
  notePlaceholder: "Magdagdag ng tala...",
  dateLabel: "PETSA",
  saveTransaction: "I-save ang Transaksyon",
  errAmount: "Maglagay ng tamang halaga.",
  errCategory: "Pumili ng kategorya.",
  errSubcategory: "Pumili ng subkategorya.",
};

const translations: Record<Language, Record<TKey, string>> = { english, filipino };

export type TVars = Record<string, string | number>;

/* t("filipino", "income") -> "Kita". Falls back to English, then to the key itself, so nothing ever renders blank. */
export function t(language: Language, key: TKey, vars?: TVars): string {
  const text = translations[language]?.[key] ?? english[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : text;
}

/* The two translated words for "transaction(s)" that go inside the delete warnings */
export const txNoun = (language: Language, count: number) => t(language, count === 1 ? "txOne" : "txMany");

/* Translated name of an accent colour, found by its hex value */
const ACCENT_KEYS: Record<string, TKey> = { "#27ae60": "accentGreen", "#3b7dd8": "accentBlue", "#e67e22": "accentOrange", "#e05282": "accentRose" };
export const accentNameKey = (hex: string): TKey | undefined => ACCENT_KEYS[hex.toLowerCase()];
