import { Navigate, Route, BrowserRouter as Router, Routes } from "react-router-dom"
import { adminRoutes, authRoutes, noAuthRoutes } from "./routes/allRoutes";
import { AuthMiddleware } from "./routes/middleware";
import NotFound from "./pages/not-found";
import { useAuth } from "./hooks/authStore";
import { useApp } from "./hooks/appStore";

function App() {
  const user = useAuth((state) => state.user);
  const apiURL = useApp((state) => state.apiURL);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to={apiURL ? (user ? '/home' : '/login') : '/init-app'} replace />} />

        {noAuthRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={<AuthMiddleware path={route.path} component={route.component} isAuthProtected={route.isAuthProtected ?? false} title={route.title} isGlobal={route.isGlobal} useHeader={route.useHeader} isAdmin={route.isAdmin} />} />
        ))}

        {authRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={<AuthMiddleware path={route.path} component={route.component} isAuthProtected={route.isAuthProtected ?? true} title={route.title} isGlobal={route.isGlobal} useHeader={route.useHeader} isAdmin={route.isAdmin} />} />
        ))}

        {adminRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={<AuthMiddleware path={route.path} component={route.component} isAuthProtected={route.isAuthProtected ?? true} title={route.title} isGlobal={route.isGlobal} useHeader={route.useHeader} isAdmin={route.isAdmin} />} />
        ))}

        <Route path="*" element={<NotFound />} />

      </Routes>
    </Router>
  )
}

export default App
