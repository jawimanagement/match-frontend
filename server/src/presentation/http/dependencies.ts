import type { Controllers } from "./controllers";
import type { AuthMiddleware } from "./middleware/auth";
export interface HttpDependencies {
  controllers: Controllers;
  middleware: AuthMiddleware;
}
