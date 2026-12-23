import type { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { buildOpenApi } from "./openapi";

export function registerDocumentationRoutes(router: Router) {
  const spec = buildOpenApi();
  // Serve the generated v2 contract as JSON.
  router.get("/openapi.json", (_req, res) => {
    res.json(spec);
  });
  const docsOptions = {
    swaggerUrl: "/v2/openapi.json",
    swaggerOptions: {
      validatorUrl: null,
      withCredentials: true,
      // Copy the readable CSRF cookie into Swagger's request header.
      requestInterceptor: (request: { headers: Record<string, string> }) => {
        const value = document.cookie
          .split("; ")
          .find((item) => item.startsWith("v2_csrf="))
          ?.split("=")[1];
        if (value) request.headers["X-CSRF-Token"] = decodeURIComponent(value);
        return request;
      },
    },
  };
  router.use(
    "/docs",
    swaggerUi.serveFiles(undefined, docsOptions),
    swaggerUi.setup(undefined, docsOptions),
  );
}
