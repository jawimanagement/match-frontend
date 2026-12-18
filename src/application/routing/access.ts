export interface RouteAccess {
  isGlobal?: boolean;
  isAdmin?: boolean;
  isAuthProtected?: boolean;
}

export function getRouteRedirect(route: RouteAccess, initialized: boolean, authenticated: boolean): string | undefined {
  if (route.isGlobal) return;
  if (!initialized) return "/init-app";
  if (route.isAdmin === false) {
    if (!authenticated && route.isAuthProtected) return "/login";
    if (authenticated && !route.isAuthProtected) return "/home";
  }
  if (route.isAdmin === true) {
    if (!authenticated && route.isAuthProtected) return "/admin/login";
    if (authenticated && !route.isAuthProtected) return "/admin/dashboard";
  }
}
