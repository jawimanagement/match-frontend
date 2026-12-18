import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { GolonganService } from "../../../application/services/golongan.service";
import { asyncHandler } from "../async-handler";
export function createGolonganController(golonganService: GolonganService) {
  const all = asyncHandler(async (req: Request, res: Response) => {
    const response = await golonganService.all();
    return sendResponse(res, response, "Data Loaded");
  });
  const golonganController = {
    all,
  };
  return golonganController;
}
