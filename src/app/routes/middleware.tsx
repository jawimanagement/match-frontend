import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { getRouteRedirect } from "@/application/routing/access";
import { useApp } from "@/presentation/stores/appStore";
import { useAuth } from "@/presentation/stores/authStore";
import AdminScreen from "@/presentation/layouts/AdminScreen";
import MatchScreen from "@/presentation/layouts/MatchScreen";
import type { RoutesProps } from "@/presentation/layouts/RouteProps";

export function AuthMiddleware(params: RoutesProps) {
  const user = useAuth(state => state.user);
  const apiURL = useApp(state => state.apiURL);
  useEffect(() => { document.title = params.title; }, [params.title]);

  const redirect = getRouteRedirect(params, Boolean(apiURL), Boolean(user));
  if (redirect) return <Navigate to={redirect} replace />;

  return params.isAdmin && params.isAuthProtected
    ? <AdminScreen params={params} userLocalStorage={user} />
    : <MatchScreen params={params} userLocalStorage={user} />;
}
