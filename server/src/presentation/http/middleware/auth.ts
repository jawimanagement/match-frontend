import type { RequestHandler } from "express";
import type { AuthService } from "../../../application/auth/auth.service";
import type { TokenService } from "../../../application/ports/auth";
import type { AuthenticatedRequest } from "../authenticated-request";
import { sendError } from "../response";
export function createAuthMiddleware(auth: AuthService, tokens: TokenService) {
    const verifyToken: RequestHandler = async (req: AuthenticatedRequest, res, next) => {
        const header = req.headers.authorization;
        if (!header?.startsWith("Bearer ")) {
            sendError(res, "Unauthorized: No token provided", 401);
            return;
        }
        const token = header.split(" ")[1];
        try {
            const payload = tokens.verify(token);
            req.user = await auth.findByTokenAndID(token, payload.id);
            next();
        }
        catch (error) {
            sendError(res, error instanceof Error ? error.message : "Forbidden: unknown user", 403);
        }
    };
    return { verifyToken };
}
export type AuthMiddleware = ReturnType<typeof createAuthMiddleware>;
