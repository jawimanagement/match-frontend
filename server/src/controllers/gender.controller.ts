import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import genderRepository from "../repositories/genderRepository";

const all = async (req: Request, res: Response) => {
    try {
        const response = await genderRepository.all();
        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const genderController = {
    all,
}

export default genderController;