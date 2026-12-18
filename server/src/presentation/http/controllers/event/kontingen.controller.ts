import type { Request, Response } from "express";
import { sendResponse } from "../../response";
import type { DataTableRequest } from "../../../../application/contracts/datatable";
import type { SaveContingentParams } from "../../../../domain/entities";
import type { EventKontingenService } from "../../../../application/services/eventKontingen.service";
import { asyncHandler } from "../../async-handler";
import { getActor } from "../../authenticated-request";
export function createEventKontingenController(
  eventKontingenService: EventKontingenService,
) {
  const getListKontingen = asyncHandler(async (req: Request, res: Response) => {
    const dataTableRequest = req.body as DataTableRequest;
    const result = await eventKontingenService.list(dataTableRequest);
    return sendResponse(res, result, "Data Loaded");
  });
  const saveKontingen = asyncHandler(async (req: Request, res: Response) => {
    const reqBody: SaveContingentParams = req.body;
    const response = await eventKontingenService.save(reqBody, getActor(req));
    return sendResponse(res, response, "Success");
  });
  const deleteKontingen = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventKontingenService.remove(id);
    return sendResponse(res, response, "Success");
  });
  const getKontingenByEvent = asyncHandler(
    async (req: Request, res: Response) => {
      const {
        eventId,
      }: {
        eventId: string;
      } = req.body;
      const response = await eventKontingenService.getByEvent(eventId);
      return sendResponse(res, response, "Data Loaded");
    },
  );
  const updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventKontingenService.updateStatus(
      id,
      getActor(req),
    );
    return sendResponse(res, response, "Success");
  });
  const eventKontingenControllers = {
    getListKontingen,
    saveKontingen,
    deleteKontingen,
    getKontingenByEvent,
    updateStatus,
  };
  return eventKontingenControllers;
}
