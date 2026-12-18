import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { DataTableRequest } from "../../../application/contracts/datatable";
import type { SaveDrawParams } from "../../../application/contracts/lotting";
import type { LottingService } from "../../../application/services/lotting.service";
import { asyncHandler } from "../async-handler";
import { getActor } from "../authenticated-request";
export function createLottingController(lottingService: LottingService) {
  const battle = {
    list: asyncHandler(async (req: Request, res: Response) => {
      const DataTableRequest = req.body as DataTableRequest;
      const response = await lottingService.battle.list(DataTableRequest);
      return sendResponse(res, response, "Data Loaded");
    }),
    save: asyncHandler(async (req: Request, res: Response) => {
      const params = req.body as SaveDrawParams;
      const response = await lottingService.battle.save(getActor(req), params);
      return sendResponse(res, response, "Success");
    }),
    listByUndian: asyncHandler(async (req: Request, res: Response) => {
      const DataTableRequest = req.body as DataTableRequest;
      const response =
        await lottingService.battle.listByUndian(DataTableRequest);
      return sendResponse(res, response, "Data Loaded");
    }),
    remove: asyncHandler(async (req: Request, res: Response) => {
      const {
        id,
      }: {
        id: string;
      } = req.body;
      const response = await lottingService.battle.remove(id);
      return sendResponse(res, response, "Data Loaded");
    }),
  };
  const pool = {
    list: asyncHandler(async (req: Request, res: Response) => {
      const DataTableRequest = req.body as DataTableRequest;
      const response = await lottingService.pool.list(DataTableRequest);
      return sendResponse(res, response, "Data Loaded");
    }),
    save: asyncHandler(async (req: Request, res: Response) => {
      const params = req.body as SaveDrawParams;
      const response = await lottingService.pool.save(getActor(req), params);
      return sendResponse(res, response, "Success");
    }),
    listByUndian: asyncHandler(async (req: Request, res: Response) => {
      const DataTableRequest = req.body as DataTableRequest;
      const response = await lottingService.pool.listByUndian(DataTableRequest);
      return sendResponse(res, response, "Data Loaded");
    }),
    remove: asyncHandler(async (req: Request, res: Response) => {
      const {
        id,
      }: {
        id: string;
      } = req.body;
      const response = await lottingService.pool.remove(id);
      return sendResponse(res, response, "Data Loaded");
    }),
  };
  const lottingController = {
    battle,
    pool,
  };
  return lottingController;
}
