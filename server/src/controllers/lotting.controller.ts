import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import { DataTableRequest } from "../utils/datatable";
import lottingRepository, { SaveDrawParams } from "../repositories/lottingRepository";

const battle = {
    // list undian
    async list(req: Request, res: Response) {
        try {
            const DataTableRequest = req.body as DataTableRequest;
            const response = await lottingRepository.battle.list(DataTableRequest);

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
            const params = req.body as SaveDrawParams;
            const response = await lottingRepository.battle.save(req, params);

            return sendResponse(res, response, "Success");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async listByUndian(req: Request, res: Response) {
        try {
            const DataTableRequest = req.body as DataTableRequest;
            const response = await lottingRepository.battle.listByUndian(DataTableRequest);

            return sendResponse(res, response, "Data Loaded");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async remove(req: Request, res: Response) {
        try {
            const { id }: { id: string } = req.body;
            const response = await lottingRepository.battle.remove(id);

            return sendResponse(res, response, "Data Loaded");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    }
}

const pool = {
    // list undian
    async list(req: Request, res: Response) {
        try {
            const DataTableRequest = req.body as DataTableRequest;
            const response = await lottingRepository.pool.list(DataTableRequest);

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
            const params = req.body as SaveDrawParams;
            const response = await lottingRepository.pool.save(req, params);

            return sendResponse(res, response, "Success");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async listByUndian(req: Request, res: Response) {
        try {
            const DataTableRequest = req.body as DataTableRequest;
            const response = await lottingRepository.pool.listByUndian(DataTableRequest);

            return sendResponse(res, response, "Data Loaded");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async remove(req: Request, res: Response) {
        try {
            const { id }: { id: string } = req.body;
            const response = await lottingRepository.pool.remove(id);

            return sendResponse(res, response, "Data Loaded");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    }
}

const lottingController = {
    battle,
    pool,
}

export default lottingController;