import FinalScoreSeni from "@/component/ui/FinalScore";
import AdminDashboard from "@/pages/admin/Dashboard";
import Data from "@/pages/admin/Data";
import AdminLogin from "@/pages/admin/login";
import Lotting from "@/pages/admin/Lotting";
import MVP from "@/pages/admin/MVP";
import Schedules from "@/pages/admin/Schedules";
import Winner from "@/pages/admin/Winner";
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
    isAdmin?: boolean;
}

const noAuthRoutes: RoutesProps[] = [
    { path: "/login", component: Login, title: "Login", useHeader: false, isAdmin: false },
    { path: "/admin/login", component: AdminLogin, title: "Admin Login", useHeader: false, isAdmin: true },
    { path: "/init-app", component: InitApp, isAuthProtected: false, title: "Init App", isGlobal: true },
].map(route => ({
    ...route,
    isGlobal: route.isGlobal ?? false,
    isAuthProtected: route?.isAuthProtected ?? false,
    useHeader: route?.useHeader ?? false,
    isAdmin: route?.isAdmin ?? false,
}));

const authRoutes: RoutesProps[] = [
    { path: "/home", component: Home, title: "Home", isGlobal: false, isAuthProtected: true, useHeader: false },
    { path: "/nilai", component: Nilai, title: "Nilai" },
    { path: "/result/artistic", component: FinalScoreSeni, title: "Artistic Result" },
    { path: "/dewan", component: Dewan, title: "Dewan", isAdmin: false },
].map(route => ({
    ...route,
    isGlobal: route.isGlobal ?? false,
    isAuthProtected: true,
    useHeader: route?.useHeader ?? true,
    isAdmin: route?.isAdmin ?? false,
}));

const adminRoutes: RoutesProps[] = [
    { path: "dashboard", component: AdminDashboard, title: "Dashboard", useHeader: true, isAdmin: true },
    { path: "data", component: Data, title: "Data", useHeader: true, isAdmin: true },
    { path: "lotting", component: Lotting, title: "Lotting", useHeader: true, isAdmin: true },
    { path: "mvp", component: MVP, title: "MVP", useHeader: true, isAdmin: true },
    { path: "schedule", component: Schedules, title: "Schedule", useHeader: true, isAdmin: true },
    { path: "winner", component: Winner, title: "Winner", useHeader: true, isAdmin: true },
].map(route => ({
    ...route,
    path: `/admin/${route.path}`,
    isAuthProtected: true,
    useHeader: route?.useHeader ?? true,
    isAdmin: route?.isAdmin ?? true,
}));

export { noAuthRoutes, authRoutes, adminRoutes };