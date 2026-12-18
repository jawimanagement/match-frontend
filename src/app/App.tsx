import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
  RouterProvider,
} from "react-router-dom";
import { AuthMiddleware } from "@/app/routes/middleware";
import NotFound from "@/presentation/pages/not-found";
import { useAuth } from "@/presentation/stores/authStore";
import ErrorPage from "@/presentation/components/ErrorPage";
import { adminRoutes, authRoutes, noAuthRoutes } from "@/app/routes/allRoutes";
const V2WorkspaceRoute = lazy(() => import("@/app/V2WorkspaceRoute"));

function App() {
  const user = useAuth((state) => state.user);

  const router = createBrowserRouter(
    createRoutesFromElements(
      <>
        <Route
          path="/"
          element={<Navigate to={user ? "/home" : "/login"} replace />}
        />

        <Route
          path="admin"
          element={
            <Navigate to={user ? "/admin/dashboard" : "/admin/login"} replace />
          }
        />

        <Route
          path="/admin/v2"
          errorElement={<ErrorPage />}
          element={
            <Suspense fallback={<p className="p-5">Loading v2 admin…</p>}>
              <V2WorkspaceRoute />
            </Suspense>
          }
        />

        {[...noAuthRoutes, ...authRoutes, ...adminRoutes].map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={
              <AuthMiddleware
                path={route.path}
                component={route.component}
                isAuthProtected={route.isAuthProtected}
                title={route.title}
                isGlobal={route.isGlobal}
                useHeader={route.useHeader}
                isAdmin={route.isAdmin}
              />
            }
            errorElement={<ErrorPage />}
          />
        ))}

        <Route path="*" element={<NotFound />} />
      </>,
    ),
    {
      basename: "/",
    },
  );

  return <RouterProvider router={router} />;
}

export default App;
import { lazy, Suspense } from "react";
