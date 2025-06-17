import dotenv from 'dotenv';
import path from 'path';

const envFile = `.env.${process.env.NODE_ENV || 'development'}`;

dotenv.config({
    path: path.resolve(process.cwd(), envFile),
}); //

export const ENV = {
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
    }
};
