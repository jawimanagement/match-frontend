/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_ADMIN_ID: string;
    readonly VITE_SITE_NAME: string;
    readonly VITE_SITE_DESCRIPTION: string;
    readonly VITE_APP_VERSION: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

//
