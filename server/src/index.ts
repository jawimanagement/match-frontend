import 'module-alias/register';
import express from "express"
import cors from "cors"
import { corsOptions } from "./config/cors";
import router from "./routes";
import { ENV } from "./config/env";
import dotenv from "dotenv"
import { sendError } from './utils/response';

const app = express();
dotenv.config();

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Routes
app.use('/api', router);

app.use((req, res) => {
    sendError(res, "Page not found", 404);
});

// Start server
app.listen(ENV.PORT, () => {
    console.log(`${ENV.MODE} server running on ${ENV.BASE_URL}:${ENV.PORT}`);
});