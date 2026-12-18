import type { Request, Response } from "express";
import { sendResponse } from "../../response";
import type {
  GetByDetailParams,
  SaveParticipantParams,
} from "../../../../application/contracts/eventPeserta";
import type { DataTableRequest } from "../../../../application/contracts/datatable";
import type { EventPesertaService } from "../../../../application/services/eventPeserta.service";
import { asyncHandler } from "../../async-handler";
import { getActor } from "../../authenticated-request";
export function createEventPesertaController(
  eventPesertaService: EventPesertaService,
) {
  const getListPeserta = asyncHandler(async (req: Request, res: Response) => {
    const dataTableRequest = req.body as DataTableRequest;
    const result = await eventPesertaService.list(dataTableRequest);
    return sendResponse(res, result, "Data Loaded");
  });
  const infoPeserta = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventPesertaService.info(id);
    return sendResponse(res, response, "Data Found");
  });
  const save = asyncHandler(async (req: Request, res: Response) => {
    const reqBody: SaveParticipantParams = req.body;
    const response = await eventPesertaService.save(reqBody, getActor(req));
    return sendResponse(res, response, "Success");
  });
  const remove = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventPesertaService.remove(id);
    return sendResponse(res, response, "Success");
  });
  const updateGroupID = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventPesertaService.updateGroupID(id, getActor(req));
    return sendResponse(res, response, "Success");
  });
  const getTeamMembers = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventPesertaService.getTeamMembers(id);
    return sendResponse(res, response, "Data Loaded");
  });
  const saveTeamMembers = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
      teamsId,
    }: {
      id: string;
      teamsId: string[];
    } = req.body;
    const response = await eventPesertaService.saveTeamMembers(
      id,
      teamsId,
      getActor(req),
    );
    return sendResponse(res, response, "Success");
  });
  const getByDetail = asyncHandler(async (req: Request, res: Response) => {
    const reqBody = req.body as GetByDetailParams;
    const response = await eventPesertaService.getByDetail(reqBody);
    return sendResponse(res, response, "Data Loaded");
  });
  const updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await eventPesertaService.updateStatus(id, getActor(req));
    return sendResponse(res, response, "Success");
  });
  const eventPesertaControllers = {
    getListPeserta,
    infoPeserta,
    save,
    remove,
    updateGroupID,
    getTeamMembers,
    saveTeamMembers,
    getByDetail,
    updateStatus,
  };
  return eventPesertaControllers;
}
