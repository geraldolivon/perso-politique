/** Routage léger (SPA) sans dépendance. */

export type AppRoute = 'home' | 'methode' | 'cartes'

export function pathToRoute(pathname: string): AppRoute {
  const p = pathname.replace(/\/+$/, '') || '/'
  if (p === '/methode') return 'methode'
  if (p === '/cartes' || p === '/tracabilite') return 'cartes'
  return 'home'
}

export function routeToPath(route: AppRoute): string {
  if (route === 'methode') return '/methode'
  if (route === 'cartes') return '/cartes'
  return '/'
}

export function navigate(route: AppRoute, replace = false): void {
  const path = routeToPath(route)
  const qs = window.location.search
  // Sur les pages doc, on garde éventuellement le profil en query pour y revenir.
  const url = route === 'home' ? `${path}${qs}` : path
  if (replace) window.history.replaceState(null, '', url)
  else window.history.pushState(null, '', url)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
