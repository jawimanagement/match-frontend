import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import { DataTableRequest } from "../utils/datatable";
import scheduleRepository, { SaveScheduleParams } from "../repositories/scheduleRepository";

const battle = {
    async list(req: Request, res: Response) {
        try {
            const dataTableRequest = req.body as DataTableRequest;
            const response = await scheduleRepository.batlle.list(dataTableRequest);

            return sendResponse(res, response, "Data Loaded");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async save(req: Request, res: Response) {
        try {
            const reqBody = req.body as SaveScheduleParams;
            const response = await scheduleRepository.batlle.save(reqBody, req);

            return sendResponse(res, response, "Success");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    }
}

const scheduleController = {
    battle,
}

export default scheduleController;