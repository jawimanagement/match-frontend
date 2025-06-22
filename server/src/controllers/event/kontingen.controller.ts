import { Request, Response } from "express";
import { sendError, sendResponse } from "../../utils/response";
import eventKontingenRepository from "../../repositories/eventKontingenRepository";
import { ColumnDefs, DataTableRequest } from "../../utils/datatable";
import { EventKontingen } from "../../domain/EventKontingen";

const getListKontingen = async (req: Request, res: Response) => {
    try {
        const dataTableRequest: DataTableRequest = {
            limit: Number(req.body.limit) || 10,
            offset: Number(req.body.offset) || 0,
            search: typeof req.body.search.value === 'string'
                ? { column: req.body.search.column, value: req.body.search.value }
                : { column: '', value: '' },
            columns: Array.isArray(req.body.columns)
                ? Array.from(req.body.columns) as ColumnDefs[] : [],
            // Add other properties if DataTableRequest requires them
        };
        const result = await eventKontingenRepository.list(dataTableRequest);
        return sendResponse(res, result, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const saveKontingen = async (req: Request, res: Response) => {
    try {
        const reqBody: EventKontingen = req.body;
        const response = await eventKontingenRepository.save(reqBody);
        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const deleteKontingen = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await eventKontingenRepository.remove(id);
        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const getKontingenByEvent = async (req: Request, res: Response) => {
    try {
        const { eventId }: { eventId: string } = req.body;
        const response = await eventKontingenRepository.getByEvent(eventId);

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const eventKontingenControllers = {
    getListKontingen,
    saveKontingen,
    deleteKontingen,
    getKontingenByEvent,
}

export default eventKontingenControllers;