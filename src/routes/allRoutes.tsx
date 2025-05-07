import Dewan from "@/pages/dewan";
import Home from "@/pages/home";
import InitApp from "@/pages/init";
import Login from "@/pages/login";
import Nilai from "@/pages/nilai";

export type RoutesProps = {
    path: string;
    component: React.ElementType | any;
    isAuthProtected?: boolean;
    title: string;
    isGlobal?: boolean;
    useHeader?: boolean;
}

const noAuthRoutes: RoutesProps[] = [
    { path: "/login", component: Login, title: "Login", useHeader: false },
    { path: "/init-app", component: InitApp, isAuthProtected: false, title: "Init App", isGlobal: true },
].map(route => ({
    ...route,
    isGlobal: route.isGlobal ?? false,
    isAuthProtected: route?.isAuthProtected ?? false,
    useHeader: route?.useHeader ?? false,
}));

const authRoutes: RoutesProps[] = [
    { path: "/home", component: Home, title: "Home", isGlobal: false, isAuthProtected: true, useHeader: false },
    { path: "/nilai/:kategoriID/:jadwalID", component: Nilai, title: "Nilai" },
    { path: "/dewan/:kategoriID/:jadwalID", component: Dewan, title: "Dewan" },
].map(route => ({
    ...route,
    isGlobal: route.isGlobal ?? false,
    isAuthProtected: true,
    useHeader: route?.useHeader ?? true,
}));

export { noAuthRoutes, authRoutes };