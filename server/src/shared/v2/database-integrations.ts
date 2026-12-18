import z from "zod";

export const databaseIntegrationSettings = z.object({
  id: z.string().length(26).optional(),
  base_revision_id: z.string().length(26).optional(),
  name: z.string().trim().min(1).max(100),
  host: z.string().trim().min(1).max(253),
  port: z.number().int().min(1).max(65535),
  database_name: z.string().min(1).max(63),
  username: z.string().min(1).max(63),
  password: z.string().max(4096).optional(),
  use_stored_password: z.boolean().default(false),
  tls_mode: z.enum(["disable", "verify-full"]),
  connect_timeout_secs: z.number().int().min(1).max(10),
  tables: z.array(z.string().regex(/^[a-z_][a-z0-9_]{0,62}$/)).min(1).max(50),
  max_attempts: z.number().int().min(1).max(20),
  initial_delay_secs: z.number().int().min(1).max(3600),
  max_delay_secs: z.number().int().min(1).max(86400),
}).strict();
export const databaseIntegrationSave = databaseIntegrationSettings.extend({ test_id: z.string().length(26) });
export const databaseIntegrationDetail = databaseIntegrationSettings.omit({ password: true, use_stored_password: true, base_revision_id: true }).extend({
  id: z.string().length(26), revision_id: z.string().length(26), revision_number: z.number().int(), password_set: z.boolean(), enabled: z.boolean(),
});
export const databaseIntegrationTestResult = z.object({ test_id: z.string().length(26), passed: z.boolean(), expires_at: z.iso.datetime({ offset: true }), error_code: z.string().optional(), message: z.string() });
export const databaseIntegrationTables = z.array(z.object({ name: z.string(), schema: z.string(), column_count: z.number().int() }));
export type DatabaseIntegrationSettings = z.infer<typeof databaseIntegrationSettings>;
export type DatabaseIntegrationSave = z.infer<typeof databaseIntegrationSave>;
export type DatabaseIntegrationDetail = z.infer<typeof databaseIntegrationDetail>;
export type DatabaseIntegrationTestResult = z.infer<typeof databaseIntegrationTestResult>;
export type DatabaseIntegrationTable = z.infer<typeof databaseIntegrationTables>[number];
