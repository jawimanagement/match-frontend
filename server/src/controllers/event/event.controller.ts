import { Request, Response } from "express";
import { sendError, sendResponse } from "../../utils/response";
import eventsRepository from "../../repositories/eventsRepository";

const listEvent = async (req: Request, res: Response) => {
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

const eventsController = {
    listEvent,
}

export default eventsController;