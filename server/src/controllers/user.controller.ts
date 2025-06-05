import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response"
import userRepository from "../repositories/userRepository";

const getAllUsers = async (req: Request, res: Response) => {
    try {
        const users = await userRepository.list();
        return sendResponse(res, users, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const userControllers = {
    getAllUsers,
}

export default userControllers;
