import type { Knex } from "knex";

type Environment = Record<string, string | undefined>;
/** Reject missing PostgreSQL settings without echoing their values. */
function required(env: Environment, key: string): string {
  const value = env[key];
  if (!value)
    throw new Error(`Missing required PostgreSQL environment variable: ${key}`);
  return value;
}

/** Validate the database endpoint, schema and TLS options from DB_* settings. */
export function postgresConnectionSettings(env: Environment) {
  const portValue = env.DB_PORT ?? "5432";
  if (
    !/^\d+$/.test(portValue) ||
    Number(portValue) < 1 ||
    Number(portValue) > 65535
  ) {
    throw new Error("DB_PORT must be an integer from 1 to 65535");
  }
  const schema = env.DB_SCHEMA ?? "public";
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(schema))
    throw new Error("DB_SCHEMA must be a PostgreSQL schema identifier");
  const sslValue = (env.DB_SSL ?? "false").toLowerCase();
  if (!["true", "false", "verify-full"].includes(sslValue))
    throw new Error("DB_SSL must be true, false, or verify-full");
  return {
    host: required(env, "DB_HOST"),
    port: Number(portValue),
    user: required(env, "DB_USER"),
    password: required(env, "DB_PASS"),
    database: required(env, "DB_NAME"),
    schema,
    ssl: sslValue !== "false",
  };
}

/** Build the bounded PostgreSQL runtime pool independently of MySQL. */
export function postgresKnexConfig(env: Environment): Knex.Config {
  const settings = postgresConnectionSettings(env);
  return {
    client: "pg",
    connection: {
      host: settings.host,
      port: settings.port,
      user: settings.user,
      password: settings.password,
      database: settings.database,
      ssl: settings.ssl ? { rejectUnauthorized: true } : false,
      connectionTimeoutMillis: 10000,
      application_name: "scoring-webadmin",
    },
    searchPath: [settings.schema],
    pool: { min: 0, max: 5, idleTimeoutMillis: 60000 },
    acquireConnectionTimeout: 15000,
  };
}

// Credentials are encoded in memory for Prisma, never written to a config file.
/** Build the migration connection URL with correctly encoded credentials. */
export function postgresConnectionUrl(env: Environment): string {
  const settings = postgresConnectionSettings(env);
  const host =
    settings.host.includes(":") && !settings.host.startsWith("[")
      ? `[${settings.host}]`
      : settings.host;
  const auth = `${encodeURIComponent(settings.user)}:${encodeURIComponent(settings.password)}`;
  const url = new URL(
    `postgresql://${auth}@${host}:${settings.port}/${encodeURIComponent(settings.database)}`,
  );
  url.searchParams.set("schema", settings.schema);
  url.searchParams.set("sslmode", settings.ssl ? "verify-full" : "disable");
  url.searchParams.set("connect_timeout", "10");
  return url.toString();
}
