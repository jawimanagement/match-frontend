import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { GenderService } from "../../../application/services/gender.service";
import { asyncHandler } from "../async-handler";
export function createGenderController(genderService: GenderService) {
  const all = asyncHandler(async (req: Request, res: Response) => {
    const response = await genderService.all();
    return sendResponse(res, response, "Data Loaded");
  });
  const genderController = {
    all,
  };
  return genderController;
}
