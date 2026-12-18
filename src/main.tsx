import { bootstrap } from "@/app/bootstrap";
import { createRoot } from "react-dom/client";
import "@/index.css";
import App from "@/app/App";
import GlobalProvider from "@/presentation/context/GlobalProvider";
import ErrorBoundary from "@/presentation/components/ErrorBoundary";

bootstrap();

const root = document.getElementById("root");
if (!root) {
  throw new Error("Root element #root not found");
}

createRoot(root).render(
  <ErrorBoundary>
    <GlobalProvider>
      <App />
    </GlobalProvider>
  </ErrorBoundary>,
);
