import { lazy, Suspense } from 'react'
import LandingPage from '@/pages/LandingPage'
import NotFoundPage from '@/pages/NotFoundPage'
import { useHashRoute } from '@/hooks/useHashRoute'
import { BG } from '@/constants/theme'
import { ErrorScreen } from '@/web/ErrorScreen'

// The web app is loaded only when someone opens "#/app",
// so the landing page bundle stays small.
const WebApp = lazy(() => import('@/web/WebApp'))

export default function App() {
  const route = useHashRoute()

  if (route === '/app') {
    return (
      // A crash, a failed download of the web app or missing Supabase settings
      // show a message with Reload instead of a blank page.
      <ErrorScreen>
        <Suspense fallback={<div className="min-h-screen" style={{ background: BG }} />}>
          <WebApp />
        </Suspense>
      </ErrorScreen>
    )
  }

  // Anything else that looks like a route ("#/xyz") is not a page
  if (route !== '/') return <NotFoundPage path={route} />

  return <LandingPage />
}
