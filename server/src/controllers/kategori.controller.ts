import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import kategoriRepository from "../repositories/kategoriRepository";

const all = async (req: Request, res: Response) => {
    try {
        const response = await kategoriRepository.all();
        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const kategoriController = {
    all,
}

export default kategoriController;