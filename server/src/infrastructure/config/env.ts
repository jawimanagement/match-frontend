import { loadEnvironment } from "./load-environment";
loadEnvironment();
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
/** Category UUIDs from environment (silat discipline types). */
export const KategoriIds = {
  TANDING: requireEnv("TANDING"),
  TANDING_PEMASALAN: requireEnv("TANDING_PEMASALAN"),
  GANDA: requireEnv("GANDA"),
  SOLO: requireEnv("SOLO"),
  TUNGGAL: requireEnv("TUNGGAL"),
  TUNGGAL_BERSENJATA: requireEnv("TUNGGAL_BERSENJATA"),
  TUNGGAL_TANGAN_KOSONG: requireEnv("TUNGGAL_TANGAN_KOSONG"),
  REGU: requireEnv("REGU"),
  TUNGGAL_PEMASALAN: requireEnv("TUNGGAL_PEMASALAN"),
  GANDA_PEMASALAN: requireEnv("GANDA_PEMASALAN"),
  REGU_PEMASALAN: requireEnv("REGU_PEMASALAN"),
  SOLO_PEMASALAN: requireEnv("SOLO_PEMASALAN"),
} as const;
/** Medal rule type keys stored in medal_rules.rule_type. */
export const MedalRuleKeys = {
  CONVERT_MEDAL: process.env.CONVERT_MEDALS ?? "convert_medal",
  EXCLUDE_CATEGORY: process.env.EXCLUDE_CATEGORY ?? "exclude_category",
  MINIMUM_ATHLETES_A_CATEGORY:
    process.env.MINIMUM_ATHLETES_A_CATEGORY ?? "minimum_athletes_a_category",
  REQUIRED_CATEGORIES_A_CONTINGENT:
    process.env.REQUIRED_CATEGORIES_A_CONTINGENT ??
    "required_categories_a_contingent",
  MINIMUM_ATHLETES_A_CONTINGENT:
    process.env.MINIMUM_ATHLETES_A_CONTINGENT ??
    "minimum_athletes_a_contingent",
} as const;
export const ENV = {
  MODE: process.env.NODE_ENV || "development",
  PORT: process.env.PORT ?? "3001",
  BASE_URL: process.env.BASE_URL || "http://localhost",
  JWT_SECRET: process.env.JWT_SECRET,
  MAIN_DB: {
    HOST: process.env.MAIN_DB_HOST,
    USER: process.env.MAIN_DB_USER,
    PASS: process.env.MAIN_DB_PASS,
    NAME: process.env.MAIN_DB_NAME,
  },
  DEWAN_DB: {
    HOST: process.env.DEWAN_DB_HOST,
    USER: process.env.DEWAN_DB_USER,
    PASS: process.env.DEWAN_DB_PASS,
    NAME: process.env.DEWAN_DB_NAME,
  },
  KATEGORI: KategoriIds,
  MEDAL_RULES: MedalRuleKeys,
} as const;
