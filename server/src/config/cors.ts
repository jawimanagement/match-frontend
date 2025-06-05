import { CorsOptions } from 'cors';
import { ENV } from './env';

export const corsOptions: CorsOptions = {
    origin: [`${ENV.BASE_URL}:${ENV.PORT}`], // Update as needed
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
    allowedHeaders: ["Authorization"],
};
