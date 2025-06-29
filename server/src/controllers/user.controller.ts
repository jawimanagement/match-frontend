import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response"
import userRepository from "../repositories/userRepository";

const getAllUsers = async (req: Request, res: Response) => {
    try {
        const response = await userRepository.list();
        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const dataDashboard = async (req: Request, res: Response) => {
    try {
        const response = await userRepository.dataDashboard();

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const userControllers = {
    getAllUsers,
    dataDashboard,
}

export default userControllers;
