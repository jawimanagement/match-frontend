import Login from "@/presentation/pages/login";
import { type RoutesProps } from "@/presentation/layouts/RouteProps";
import AdminLogin from "@/presentation/pages/admin/login";
import InitApp from "@/presentation/pages/init";
import Home from "@/presentation/pages/home";
import Nilai from "@/presentation/pages/nilai/index";
import FinalScoreSeni from "@/presentation/components/ui/FinalScore";
import Dewan from "@/presentation/pages/dewan/index";
import AdminDashboard from "@/presentation/pages/admin/Dashboard";
import Data from "@/presentation/pages/admin/Data";
import Lotting from "@/presentation/pages/admin/Lotting";
import MVP from "@/presentation/pages/admin/MVP";
import Schedules from "@/presentation/pages/admin/Schedules";
import Winner from "@/presentation/pages/admin/Winner";

const noAuthRoutes: RoutesProps[] = [
  {
    path: "/login",
    component: Login,
    title: "Login",
    useHeader: false,
    isAdmin: false,
  },
  {
    path: "/admin/login",
    component: AdminLogin,
    title: "Login",
    useHeader: false,
    isAdmin: true,
  },
  {
    path: "/init-app",
    component: InitApp,
    isAuthProtected: false,
    title: "Init App",
    isGlobal: true,
  },
].map((route) => ({
  ...route,
  isGlobal: route.isGlobal ?? false,
  isAuthProtected: route?.isAuthProtected ?? false,
  useHeader: route?.useHeader ?? false,
  isAdmin: route?.isAdmin ?? false,
}));

const authRoutes: RoutesProps[] = [
  {
    path: "/home",
    component: Home,
    title: "Home",
    isGlobal: false,
    isAuthProtected: true,
    useHeader: false,
  },
  { path: "/nilai", component: Nilai, title: "Nilai" },
  {
    path: "/result/artistic",
    component: FinalScoreSeni,
    title: "Artistic Result",
  },
  { path: "/dewan", component: Dewan, title: "Dewan", isAdmin: false },
].map((route) => ({
  ...route,
  isGlobal: route.isGlobal ?? false,
  isAuthProtected: true,
  useHeader: route?.useHeader ?? true,
  isAdmin: route?.isAdmin ?? false,
}));

const adminRoutes: RoutesProps[] = [
  {
    path: "dashboard",
    component: AdminDashboard,
    title: "Dashboard",
    useHeader: true,
    isAdmin: true,
  },
  {
    path: "data",
    component: Data,
    title: "Data",
    useHeader: true,
    isAdmin: true,
  },
  {
    path: "lotting",
    component: Lotting,
    title: "Lotting",
    useHeader: true,
    isAdmin: true,
  },
  { path: "mvp", component: MVP, title: "MVP", useHeader: true, isAdmin: true },
  {
    path: "schedule",
    component: Schedules,
    title: "Schedule",
    useHeader: true,
    isAdmin: true,
  },
  {
    path: "winner",
    component: Winner,
    title: "Winner",
    useHeader: true,
    isAdmin: true,
  },
].map((route) => ({
  ...route,
  path: `/admin/${route.path}`,
  isAuthProtected: true,
  useHeader: route?.useHeader ?? true,
  isAdmin: route?.isAdmin ?? true,
}));

export { noAuthRoutes, authRoutes, adminRoutes };
