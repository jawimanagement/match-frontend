import { loadEnvironment } from "../config/load-environment";

import type { V2Config } from "../../shared/v2/config";
/** Load the JWT, cookie and origin settings used by the v2 composition root. */
export function v2Config(): V2Config {
  loadEnvironment();
  /** Reject missing or undersized secrets before serving authentication. */
  const secret = (name: string) => {
    const value = process.env[name];
    if (!value || value.length < 32)
      throw new Error(`${name} must contain at least 32 characters`);
    return value;
  };
  const port = process.env.PORT ?? "3001";
  const base = process.env.BASE_URL ?? "http://localhost";
  return {
    accessSecret: secret("V2_JWT_ACCESS_SECRET"),
    refreshSecret: secret("V2_JWT_REFRESH_SECRET"),
    csrfSecret: secret("V2_CSRF_SECRET"),
    origins: (
      process.env.V2_CORS_ORIGINS ??
      `http://localhost:5173,http://127.0.0.1:5173,${base}:${port},http://localhost:8081`
    )
      .split(",")
      .map((value) => new URL(value.trim()).origin),
    secureCookies: process.env.V2_COOKIE_SECURE === "true",
    accessSeconds: 900,
    refreshSeconds: 604800,
  };
}
