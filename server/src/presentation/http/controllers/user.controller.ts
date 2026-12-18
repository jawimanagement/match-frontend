import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { UserService } from "../../../application/services/user.service";
import { asyncHandler } from "../async-handler";
export function createUserController(userService: UserService) {
  const getAllUsers = asyncHandler(async (req: Request, res: Response) => {
    const response = await userService.list();
    return sendResponse(res, response, "Data Loaded");
  });
  const dataDashboard = asyncHandler(async (req: Request, res: Response) => {
    const response = await userService.dataDashboard();
    return sendResponse(res, response, "Data Loaded");
  });
  const userControllers = {
    getAllUsers,
    dataDashboard,
  };
  return userControllers;
}
