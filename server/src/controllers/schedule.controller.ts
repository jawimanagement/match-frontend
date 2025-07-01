import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import { DataTableRequest } from "../utils/datatable";
import scheduleRepository, { EditPropertiesParams, SaveScheduleParams, SetWinnerParams } from "../repositories/scheduleRepository";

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
    },
    async setWinner(req: Request, res: Response) {
        try {
            const reqBody = req.body as SetWinnerParams;
            const response = await scheduleRepository.batlle.setWinner(reqBody, req);

            return sendResponse(res, response, "Success");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
}

const all = {
    async list(req: Request, res: Response) {
        try {
            const dataTableRequest = req.body as DataTableRequest;
            const response = await scheduleRepository.all.list(dataTableRequest);

            return sendResponse(res, response, "Data Loaded");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async info(req: Request, res: Response) {
        try {
            const { id }: { id: string } = req.body;
            const response = await scheduleRepository.all.info(id);

            return sendResponse(res, response, "Data Loaded");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async editProperties(req: Request, res: Response) {
        try {
            const reqBody = req.body as EditPropertiesParams;
            const response = await scheduleRepository.all.editProperties(reqBody, req);

            return sendResponse(res, response, "Success");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
    async moveOrdering(req: Request, res: Response) {
        try {
            const { id }: { id: string[] } = req.body;
            const response = await scheduleRepository.all.moveOrdering(id, req);

            return sendResponse(res, response, "Success");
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
            const response = await scheduleRepository.all.remove(id);

            return sendResponse(res, response, "Success");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
}

const pool = {
    async list(req: Request, res: Response) {
        try {
            const dataTableRequest = req.body as DataTableRequest;
            const response = await scheduleRepository.pool.list(dataTableRequest);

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
            const response = await scheduleRepository.pool.save(reqBody, req);

            return sendResponse(res, response, "Success");
        } catch (error: any) {
            if (error instanceof Error) {
                return sendError(res, error.message);
            }
            return sendError(res, 'An unknown error occurred');
        }
    },
}

const scheduleController = {
    battle,
    all,
    pool,
}

export default scheduleController;