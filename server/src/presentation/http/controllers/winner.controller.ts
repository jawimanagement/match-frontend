import type { Request, Response } from "express";
import type { DataTableRequest } from "../../../application/contracts/datatable";
import { sendResponse } from "../response";
import type { WinnerService } from "../../../application/services/winner.service";
import { asyncHandler } from "../async-handler";
export function createWinnerController(winnerService: WinnerService) {
  const list = asyncHandler(async (req: Request, res: Response) => {
    const request = req.body as DataTableRequest;
    const response = await winnerService.list(request);
    return sendResponse(res, response, "Data Loaded");
  });
  const listMedals = asyncHandler(async (req: Request, res: Response) => {
    const request = req.body as DataTableRequest;
    const response = await winnerService.listMedals(request);
    return sendResponse(res, response, "Data Loaded");
  });
  const winnerController = {
    list,
    listMedals,
  };
  return winnerController;
}
