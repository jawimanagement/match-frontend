import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { KategoriService } from "../../../application/services/kategori.service";
import { asyncHandler } from "../async-handler";
export function createKategoriController(kategoriService: KategoriService) {
  const all = asyncHandler(async (req: Request, res: Response) => {
    const response = await kategoriService.all();
    return sendResponse(res, response, "Data Loaded");
  });
  const kategoriController = {
    all,
  };
  return kategoriController;
}
