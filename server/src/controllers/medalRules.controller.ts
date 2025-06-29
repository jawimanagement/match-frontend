import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import medalRulesRepository, { SaveMedalRulesParams } from "../repositories/medalRulesRepository";

const save = async (req: Request, res: Response) => {
    try {
        const request = req.body as SaveMedalRulesParams;
        const response = await medalRulesRepository.save(request, req);

        return sendResponse(res, response, "Success");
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
        const response = await medalRulesRepository.info(id);

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const medalRulesController = {
    save,
    info,
};

export default medalRulesController;