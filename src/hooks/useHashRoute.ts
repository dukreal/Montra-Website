import { useEffect, useState } from 'react'

// Reads the current route from the URL hash.
// "#/app" -> "/app", "#/" or no hash -> "/".
// Plain "#section" anchors are not routes, so they count as the landing page.
// A trailing slash is ignored ("#/app/" -> "/app"); anything else unknown is shown as "not found" by App.
function readRoute() {
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw.startsWith('/')) return '/'
  return raw.length > 1 ? raw.replace(/\/+$/, '') || '/' : raw
}

export function useHashRoute() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const onHashChange = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return route
}