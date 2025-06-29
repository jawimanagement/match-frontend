import { Request, Response } from "express";
import { DataTableRequest } from "../utils/datatable";
import { sendError, sendResponse } from "../utils/response";
import winnerRepository from "../repositories/winnerRepository";

const list = async (req: Request, res: Response) => {
    try {
        const request = req.body as DataTableRequest;
        const response = await winnerRepository.list(request);

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const listMedals = async (req: Request, res: Response) => {
    try {
        const request = req.body as DataTableRequest;
        const response = await winnerRepository.listMedals(request);

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const winnerController = {
    list,
    listMedals,
};

export default winnerController;