import { Request, Response } from "express";
import { sendError, sendResponse } from "../../utils/response";
import eventsRepository, { EditEventParams, ImportEventDataParams } from "../../repositories/eventsRepository";
import { DataTableRequest } from "../../utils/datatable";

const all = async (req: Request, res: Response) => {
    try {
        const response = await eventsRepository.all();
        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const list = async (req: Request, res: Response) => {
    try {
        const dataTableRequest = req.body as DataTableRequest;
        const result = await eventsRepository.list(dataTableRequest);
        return sendResponse(res, result, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const info = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await eventsRepository.info(id);

        return sendResponse(res, response, "Data Found");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const update = async (req: Request, res: Response) => {
    try {
        const params: EditEventParams = req.body;
        const response = await eventsRepository.update(params, req);
        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const resetData = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await eventsRepository.resetData(id);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const importData = async (req: Request, res: Response) => {
    try {
        const payloads: ImportEventDataParams = req.body;
        const response = await eventsRepository.importData(payloads, req);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const eventsController = {
    all,
    list,
    info,
    update,
    resetData,
    importData,
}

export default eventsController;