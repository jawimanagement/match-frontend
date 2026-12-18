/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_ADMIN_ID: string;
    readonly VITE_SITE_NAME: string;
    readonly VITE_SITE_DESCRIPTION: string;
    readonly VITE_APP_VERSION: string;
    readonly VITE_ADMIN_API_URL: string;
    readonly VITE_ADMIN_V2_API_URL?: string;
    readonly VITE_KATEGORI_TANDING_ID: string;
    readonly VITE_KATEGORI_TANDING_CHAMPIONSHIP: string;
    readonly VITE_KATEGORI_JURUS_BAKU: string;
    readonly VITE_KATEGORI_GANDA_ID: string;
    readonly VITE_KATEGORI_GANDA_ID: string;
    readonly VITE_KATEGORI_SOLO_ID: string;
    readonly VITE_KATEGORI_TUNGGAL_ID: string;
    readonly VITE_KATEGORI_TUNGGAL_BERSENJATA: string;
    readonly VITE_KATEGORI_TUNGGAL_TANGAN_KOSONG: string;
    readonly VITE_KATEGORI_REGU_ID: string;
    readonly VITE_GOLONGAN_USIA_DINI: string;
    readonly VITE_GOLONGAN_PRA_REMAJA: string;
    readonly VITE_KATEGORI_TUNGGAL_PEMASALAN: string;
    readonly VITE_KATEGORI_GANDA_PEMASALAN: string;
    readonly VITE_KATEGORI_REGU_PEMASALAN: string;
    readonly VITE_KATEGORI_SOLO_PEMASALAN: string;
    readonly VITE_KATEGORI_FESTIVAL_PERORANGAN: string;
    readonly VITE_KATEGORI_FESTIVAL_PERORANGAN: string;
    readonly VITE_KATEGORI_FESTIVAL_BERPASANGAN: string;
    readonly VITE_KATEGORI_FESTIVAL_BERKELOMPOK: string;
    readonly VITE_CONVERT_MEDALS: string;
    readonly VITE_MINIMUM_ATHLETES_A_CATEGORY: string;
    readonly VITE_EXCLUDE_CATEGORY: string;
    readonly VITE_MINIMUM_ATHLETES_A_CONTINGENT: string;
    readonly VITE_REQUIRED_CATEGORIES_A_CONTINGENT: string;
    readonly VITE_REQUIRED_CATEGORIES_A_CONTINGENT: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

//
