import { Request, Response } from "express";
import { sendError, sendResponse } from "../../utils/response";
import { DataTableRequest } from "../../utils/datatable";
import eventDetailRepository from "../../repositories/eventDetailRepository";

const list = async (req: Request, res: Response) => {
    try {
        const request = req.body as DataTableRequest;
        const response = await eventDetailRepository.list(request);

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const editPorperties = async (req: Request, res: Response) => {
    try {
        const request = req.body as { round: number | null, min: string | null, sec: string | null, id: string[] };
        const response = await eventDetailRepository.editPorperties(request, req);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const all = async (req: Request, res: Response) => {
    try {
        const response = await eventDetailRepository.all();
        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const eventDetailController = {
    list,
    editPorperties,
    all,
}

export default eventDetailController;