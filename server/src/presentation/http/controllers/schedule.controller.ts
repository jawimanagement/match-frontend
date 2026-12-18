import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { DataTableRequest } from "../../../application/contracts/datatable";
import type {
  EditPropertiesParams,
  SaveScheduleParams,
  SetWinnerParams,
} from "../../../application/contracts/schedule";
import type { ScheduleService } from "../../../application/services/schedule.service";
import { asyncHandler } from "../async-handler";
import { getActor } from "../authenticated-request";
export function createScheduleController(scheduleService: ScheduleService) {
  const battle = {
    list: asyncHandler(async (req: Request, res: Response) => {
      const dataTableRequest = req.body as DataTableRequest;
      const response = await scheduleService.battle.list(dataTableRequest);
      return sendResponse(res, response, "Data Loaded");
    }),
    save: asyncHandler(async (req: Request, res: Response) => {
      const reqBody = req.body as SaveScheduleParams;
      const response = await scheduleService.battle.save(
        reqBody,
        getActor(req),
      );
      return sendResponse(res, response, "Success");
    }),
    setWinner: asyncHandler(async (req: Request, res: Response) => {
      const reqBody = req.body as SetWinnerParams;
      const response = await scheduleService.battle.setWinner(
        reqBody,
        getActor(req),
      );
      return sendResponse(res, response, "Success");
    }),
  };
  const all = {
    list: asyncHandler(async (req: Request, res: Response) => {
      const dataTableRequest = req.body as DataTableRequest;
      const response = await scheduleService.all.list(dataTableRequest);
      return sendResponse(res, response, "Data Loaded");
    }),
    info: asyncHandler(async (req: Request, res: Response) => {
      const {
        id,
      }: {
        id: string;
      } = req.body;
      const response = await scheduleService.all.info(id);
      return sendResponse(res, response, "Data Loaded");
    }),
    editProperties: asyncHandler(async (req: Request, res: Response) => {
      const reqBody = req.body as EditPropertiesParams;
      const response = await scheduleService.all.editProperties(
        reqBody,
        getActor(req),
      );
      return sendResponse(res, response, "Success");
    }),
    moveOrdering: asyncHandler(async (req: Request, res: Response) => {
      const {
        id,
      }: {
        id: string[];
      } = req.body;
      const response = await scheduleService.all.moveOrdering(
        id,
        getActor(req),
      );
      return sendResponse(res, response, "Success");
    }),
    remove: asyncHandler(async (req: Request, res: Response) => {
      const {
        id,
      }: {
        id: string;
      } = req.body;
      const response = await scheduleService.all.remove(id);
      return sendResponse(res, response, "Success");
    }),
  };
  const pool = {
    list: asyncHandler(async (req: Request, res: Response) => {
      const dataTableRequest = req.body as DataTableRequest;
      const response = await scheduleService.pool.list(dataTableRequest);
      return sendResponse(res, response, "Data Loaded");
    }),
    save: asyncHandler(async (req: Request, res: Response) => {
      const reqBody = req.body as SaveScheduleParams;
      const response = await scheduleService.pool.save(reqBody, getActor(req));
      return sendResponse(res, response, "Success");
    }),
  };
  const scheduleController = {
    battle,
    all,
    pool,
  };
  return scheduleController;
}
