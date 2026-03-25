const PROTECTED_ROUTE_PREFIXES = ['/contractor', '/admin']
const PROTECTED_ROUTES = [
  '/budget',
  '/payments',
  '/evidence',
  '/contracts',
  '/acceptance',
  '/profile',
]

export function isProtectedPreviewRoute(route: string) {
  return (
    PROTECTED_ROUTES.includes(route) || PROTECTED_ROUTE_PREFIXES.some((prefix) => route.startsWith(prefix))
  )
}

export function getPublicPreviewRoutes(routes: string[]) {
  return routes.filter((route) => !isProtectedPreviewRoute(route))
}

export function getPublicPreviewVisualStyle() {
  return {
    theme: 'neutral-light',
    showSensitiveBadges: false,
    showTamperMetadata: false,
  }
}
