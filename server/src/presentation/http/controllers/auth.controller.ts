import type { Request, Response } from "express";
import { sendResponse } from "../response";
import { asyncHandler } from "../async-handler";
import { parseDataTableRequest } from "../parse-datatable";
import type { AuthService } from "../../../application/auth/auth.service";
export function createAuthController(authService: AuthService) {
  const login = asyncHandler(async (req: Request, res: Response) => {
    const { username, password } = req.body as {
      username: string;
      password: string;
    };
    const response = await authService.login({ username, password });
    sendResponse(res, response, "You are logged in");
  }, true);
  const logout = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.body as {
      id: string;
    };
    const response = await authService.logout(id);
    sendResponse(res, response, "You are logged out");
  }, true);
  const terminateSession = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.body as {
      id: string;
    };
    const response = await authService.terminateSession(id);
    sendResponse(res, response, "Success");
  }, true);
  const onlineUser = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.onlineUser(parseDataTableRequest(req));
    sendResponse(res, result, "Data Loaded");
  }, true);
  const authController = {
    login,
    logout,
    onlineUser,
    terminateSession,
  };
  return authController;
}
