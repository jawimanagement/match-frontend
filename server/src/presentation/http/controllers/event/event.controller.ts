import type { Request, Response } from "express";
import { sendResponse } from "../../response";
import type {
  EditEventParams,
  ImportEventDataParams,
} from "../../../../application/contracts/events";
import type { DataTableRequest } from "../../../../application/contracts/datatable";
import type { EventsService } from "../../../../application/services/events.service";
import { asyncHandler } from "../../async-handler";
import { getActor } from "../../authenticated-request";
export function createEventsController(eventsService: EventsService) {
  const all = asyncHandler(async (req: Request, res: Response) => {
    const response = await eventsService.all();
    return sendResponse(res, response, "Data Loaded");
  });
  const list = asyncHandler(async (req: Request, res: Response) => {
    const dataTableRequest = req.body as DataTableRequest;
    const result = await eventsService.list(dataTableRequest);
    return sendResponse(res, result, "Data Loaded");
  });
  const info = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventsService.info(id);
    return sendResponse(res, response, "Data Found");
  });
  const update = asyncHandler(async (req: Request, res: Response) => {
    const params: EditEventParams = req.body;
    const response = await eventsService.update(params, getActor(req));
    return sendResponse(res, response, "Success");
  });
  const resetData = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventsService.resetData(id);
    return sendResponse(res, response, "Success");
  });
  const importData = asyncHandler(async (req: Request, res: Response) => {
    const payloads: ImportEventDataParams = req.body;
    const response = await eventsService.importData(payloads, getActor(req));
    return sendResponse(res, response, "Success");
  });
  const eventsController = {
    all,
    list,
    info,
    update,
    resetData,
    importData,
  };
  return eventsController;
}
