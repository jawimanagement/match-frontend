import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { DataTableRequest } from "../../../application/contracts/datatable";
import type { MvpService } from "../../../application/services/mvp.service";
import { asyncHandler } from "../async-handler";
export function createMvpController(mvpService: MvpService) {
  const list = asyncHandler(async (req: Request, res: Response) => {
    const request = req.body as DataTableRequest;
    const response = await mvpService.list(request);
    return sendResponse(res, response, "Data Loaded");
  });
  const mvpController = {
    list,
  };
  return mvpController;
}
