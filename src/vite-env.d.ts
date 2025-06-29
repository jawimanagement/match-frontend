/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_ADMIN_ID: string;
    readonly VITE_SITE_NAME: string;
    readonly VITE_SITE_DESCRIPTION: string;
    readonly VITE_APP_VERSION: string;
    readonly VITE_ADMIN_API_URL: string;
    readonly KATEGORI_TANDING_ID: string;
    readonly KATEGORI_TANDING_CHAMPIONSHIP: string;
    readonly KATEGORI_JURUS_BAKU: string;
    readonly KATEGORI_GANDA_ID: string;
    readonly KATEGORI_GANDA_ID: string;
    readonly KATEGORI_SOLO_ID: string;
    readonly KATEGORI_TUNGGAL_ID: string;
    readonly KATEGORI_TUNGGAL_BERSENJATA: string;
    readonly KATEGORI_TUNGGAL_TANGAN_KOSONG: string;
    readonly KATEGORI_REGU_ID: string;
    readonly GOLONGAN_USIA_DINI: string;
    readonly GOLONGAN_PRA_REMAJA: string;
    readonly KATEGORI_TUNGGAL_PEMASALAN: string;
    readonly KATEGORI_GANDA_PEMASALAN: string;
    readonly KATEGORI_REGU_PEMASALAN: string;
    readonly KATEGORI_SOLO_PEMASALAN: string;
    readonly KATEGORI_FESTIVAL_PERORANGAN: string;
    readonly KATEGORI_FESTIVAL_PERORANGAN: string;
    readonly KATEGORI_FESTIVAL_BERPASANGAN: string;
    readonly KATEGORI_FESTIVAL_BERKELOMPOK: string;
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
