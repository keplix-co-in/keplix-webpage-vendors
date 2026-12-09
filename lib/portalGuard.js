// Pure helper for the portal layout guard (no React/aliases) so node:test can
// cover it.

/**
 * L-15: where a signed-in vendor should be sent instead of the portal, or null
 * to stay. `landingRoute` is landingRouteFor(user): '/dashboard' means the
 * account may use the portal; '/onboarding[...]' means registration is
 * unfinished; null means a non-vendor account (left alone here -- the server
 * rejects its calls). Never redirects the dev preview's stand-in vendor.
 */
export function portalRedirectFor(landingRoute, isPreview = false) {
  if (isPreview || !landingRoute) return null;
  return landingRoute.startsWith('/onboarding') ? landingRoute : null;
}
