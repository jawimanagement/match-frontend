import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { KelasService } from "../../../application/services/kelas.service";
import { asyncHandler } from "../async-handler";
export function createKelasController(kelasService: KelasService) {
  const all = asyncHandler(async (req: Request, res: Response) => {
    const response = await kelasService.all();
    return sendResponse(res, response, "Data Loaded");
  });
  const kelasController = {
    all,
  };
  return kelasController;
}
