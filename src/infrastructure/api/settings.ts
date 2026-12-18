export interface ApiSettings {
  getScoringHost: () => string | null;
  getAuthToken: () => string | null;
}
let settings: ApiSettings | undefined;
export function configureApiSettings(value: ApiSettings): void {
  settings = value;
}
export function getApiSettings(): ApiSettings {
  if (!settings) throw new Error("API settings have not been configured");
  return settings;
}
