export interface V2Config {
  accessSecret: string;
  refreshSecret: string;
  csrfSecret: string;
  origins: string[];
  secureCookies: boolean;
  accessSeconds: number;
  refreshSeconds: number;
}
