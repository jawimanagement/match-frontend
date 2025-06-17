import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import golonganRepository from "../repositories/golonganRepository";

const all = async (req: Request, res: Response) => {
    try {
        const response = await golonganRepository.all();
        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const golonganController = {
    all,
}

export default golonganController;