import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import { DataTableRequest } from "../utils/datatable";
import mvpRepository from "../repositories/mvpRepository";

const list = async (req: Request, res: Response) => {
    try {
        const request = req.body as DataTableRequest;
        const response = await mvpRepository.list(request);

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const mvpController = {
    list,
};

export default mvpController;