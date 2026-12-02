import { BG, PANEL, HAIR, INK, SUB, ACCENT } from '@/constants/theme'

// Shown for an unknown address such as "#/xyz" (only "#/" and "#/app" exist).
// Uses the language saved in this browser, like the web app's error screen.
const TEXT = {
  english: { title: 'Page not found', body: "There's no page at this address. It may have been mistyped or moved.", home: 'Go to home page', app: 'Open web app' },
  filipino: { title: 'Hindi nahanap ang page', body: 'Walang page sa address na ito. Maaaring mali ang pagkaka-type o nailipat na ito.', home: 'Pumunta sa home page', app: 'Buksan ang web app' },
} as const

function savedLanguage(): keyof typeof TEXT {
  try {
    return JSON.parse(localStorage.getItem('montra-settings') || '{}').language === 'filipino' ? 'filipino' : 'english'
  } catch {
    return 'english'
  }
}

export default function NotFoundPage({ path }: { path: string }) {
  const lang = savedLanguage()
  const t = TEXT[lang]
  const link: React.CSSProperties = { minHeight: 48, padding: '0 22px', borderRadius: 12, fontSize: 16, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', flex: '1 1 160px' }
  return (
    <main lang={lang === 'filipino' ? 'fil' : 'en'} className="min-h-screen flex items-center justify-center p-6" style={{ background: BG }}>
      <div className="w-full" style={{ maxWidth: 480, background: PANEL, border: `1px solid ${HAIR}`, borderRadius: 24, padding: 32 }}>
        <p style={{ margin: 0, color: ACCENT, fontSize: 15, fontWeight: 700, letterSpacing: '0.06em' }}>404</p>
        <h1 style={{ margin: '8px 0 0', color: INK, fontSize: 26, fontWeight: 800, lineHeight: 1.25 }}>{t.title}</h1>
        <p style={{ margin: '12px 0 0', color: SUB, fontSize: 16, lineHeight: 1.55 }}>{t.body}</p>
        <p style={{ margin: '12px 0 0', color: SUB, fontSize: 15, wordBreak: 'break-all' }}><code>#{path}</code></p>
        <div className="flex flex-wrap" style={{ gap: 12, marginTop: 24 }}>
          <a href="#/" style={{ ...link, background: ACCENT, color: '#0b0f0c' }}>{t.home}</a>
          <a href="#/app" style={{ ...link, color: INK, border: `1px solid ${HAIR}` }}>{t.app}</a>
        </div>
      </div>
    </main>
  )
}
