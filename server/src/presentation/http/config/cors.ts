import type { CorsOptions } from "cors";
export const corsOptions: CorsOptions = {
  origin: "*", // Update as needed
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: false,
  allowedHeaders: ["Authorization", "Content-Type"],
};
