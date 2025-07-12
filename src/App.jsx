import { createBrowserRouter, createRoutesFromElements, Navigate, redirect, Route, RouterProvider } from "react-router-dom"
import { AuthMiddleware } from "./routes/middleware";
import NotFound from "./pages/not-found";
import { useAuth } from "./hooks/authStore";
import { useApp } from "./hooks/appStore";
import ErrorPage from "./component/ErrorPage";
import { adminRoutes, authRoutes, noAuthRoutes } from "./routes/allRoutes";

function App() {
  const user = useAuth((state) => state.user);
  const apiURL = useApp((state) => state.apiURL);

  const router = createBrowserRouter(
    createRoutesFromElements(
      <>
        <Route path="/" element={<Navigate to={user ? "/home" : "/login"} replace />} />

        <Route path="admin" element={<Navigate to={user ? "/admin/dashboard" : "/admin/login"} replace />} />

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
      </>
    ),
    {
      basename: '/v2'
    }
  );

  return <RouterProvider router={router} />;
}

export default App
