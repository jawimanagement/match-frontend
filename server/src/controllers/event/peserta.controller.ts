import { Request, Response } from "express";
import { sendError, sendResponse } from "../../utils/response";
import eventPesertaRepository, { savePesertaParams } from "../../repositories/eventPesertaRepository";
import { ColumnDefs, DataTableRequest } from "../../utils/datatable";

const getListPeserta = async (req: Request, res: Response) => {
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
        const result = await eventPesertaRepository.list(dataTableRequest);
        return sendResponse(res, result, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const infoPeserta = async (req: Request, res: Response) => {
    try {
        const id: string = req.body.id;
        const response = await eventPesertaRepository.info(id);

        return sendResponse(res, response, "Data Found");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const save = async (req: Request, res: Response) => {
    try {
        const reqBody: savePesertaParams = req.body;
        const response = await eventPesertaRepository.save(reqBody);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const remove = async (req: Request, res: Response) => {
    try {
        const id: string = req.body.id;
        const response = await eventPesertaRepository.remove(id);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const eventPesertaControllers = {
    getListPeserta,
    infoPeserta,
    save,
    remove,
}

export default eventPesertaControllers;