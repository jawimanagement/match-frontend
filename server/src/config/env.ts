import dotenv from 'dotenv';
import path from 'path';

dotenv.config({
    path: ".env",
});

const envFile = `.env.${process.env.NODE_ENV || 'development'}`;

dotenv.config({
    path: path.resolve(process.cwd(), envFile),
}); //

export const ENV = {
    MODE: process.env.NODE_ENV,
    PORT: process.env.PORT || '3000',
    BASE_URL: process.env.BASE_URL || 'http://localhost',
    JWT_SECRET: process.env.JWT_SECRET,
    JAWI_DB: {
        HOST: process.env.JAWI_DB_HOST,
        USER: process.env.JAWI_DB_USER,
        PASS: process.env.JAWI_DB_PASS,
        NAME: process.env.JAWI_DB_NAME,
    },
    BETA_DB: {
        HOST: process.env.BETA_DB_HOST,
        USER: process.env.BETA_DB_USER,
        PASS: process.env.BETA_DB_PASS,
        NAME: process.env.BETA_DB_NAME,
    },
    DEWAN_DB: {
        HOST: process.env.DEWAN_DB_HOST,
        USER: process.env.DEWAN_DB_USER,
        PASS: process.env.DEWAN_DB_PASS,
        NAME: process.env.DEWAN_DB_NAME,
    },
    KATEGORI: {
        TANDING: process.env.TANDING,
        TANDING_PEMASALAN: process.env.TANDING_PEMASALAN,
        JURUS_BAKU: process.env.JURUS_BAKU,
        GANDA: process.env.GANDA,
        SOLO: process.env.SOLO,
        TUNGGAL: process.env.TUNGGAL,
        TUNGGAL_BERSENJATA: process.env.TUNGGAL_BERSENJATA,
        TUNGGAL_TANGAN_KOSONG: process.env.TUNGGAL_TANGAN_KOSONG,
        REGU: process.env.REGU,
        TUNGGAL_PEMASALAN: process.env.TUNGGAL_PEMASALAN,
        GANDA_PEMASALAN: process.env.GANDA_PEMASALAN,
        REGU_PEMASALAN: process.env.REGU_PEMASALAN,
        SOLO_PEMASALAN: process.env.SOLO_PEMASALAN,
        FESTIVAL_PERORANGAN: process.env.FESTIVAL_PERORANGAN,
        FESTIVAL_BERPASANGAN: process.env.FESTIVAL_BERPASANGAN,
        FESTIVAL_BERKELOMPOK: process.env.FESTIVAL_BERKELOMPOK,
    },
    MEDAL_RULES: {
        CONVERT_MEDAL: process.env.CONVERT_MEDALS,
        MINIMUM_ATHLETES_A_CATEGORY: process.env.MINIMUM_ATHLETES_A_CATEGORY,
        EXCLUDE_CATEGORY: process.env.EXCLUDE_CATEGORY,
        MINIMUM_ATHLETES_A_CONTINGENT: process.env.MINIMUM_ATHLETES_A_CONTINGENT,
        REQUIRED_CATEGORIES_A_CONTINGENT: process.env.REQUIRED_CATEGORIES_A_CONTINGENT,
        WEIGHT_TOLERANCE: process.env.WEIGHT_TOLERANCE,
    }
};
