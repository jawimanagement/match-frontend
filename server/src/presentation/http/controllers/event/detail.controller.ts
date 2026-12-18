import type { Request, Response } from "express";
import { sendResponse } from "../../response";
import type { DataTableRequest } from "../../../../application/contracts/datatable";
import type { EventDetailService } from "../../../../application/services/eventDetail.service";
import { asyncHandler } from "../../async-handler";
import { getActor } from "../../authenticated-request";
export function createEventDetailController(
  eventDetailService: EventDetailService,
) {
  const list = asyncHandler(async (req: Request, res: Response) => {
    const request = req.body as DataTableRequest;
    const response = await eventDetailService.list(request);
    return sendResponse(res, response, "Data Loaded");
  });
  const editProperties = asyncHandler(async (req: Request, res: Response) => {
    const request = req.body as {
      round: number | null;
      min: string | null;
      sec: string | null;
      id: string[];
    };
    const response = await eventDetailService.editProperties(
      request,
      getActor(req),
    );
    return sendResponse(res, response, "Success");
  });
  const all = asyncHandler(async (req: Request, res: Response) => {
    const response = await eventDetailService.all();
    return sendResponse(res, response, "Data Loaded");
  });
  const eventDetailController = {
    list,
    editProperties,
    all,
  };
  return eventDetailController;
}
