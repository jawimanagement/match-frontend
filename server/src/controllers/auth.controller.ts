import { Request, Response } from "express";
import { sendError, sendResponse } from "../utils/response";
import authRepository from "../repositories/authRepository";
import { ColumnDefs, DataTableRequest } from "../utils/datatable";

const login = async (req: Request, res: Response) => {
    try {
        const { username, password }: { username: string, password: string } = req.body;
        const response = await authRepository.login({ username, password });

        return sendResponse(res, response, "You are logged in");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const logout = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await authRepository.logout(id);

        return sendResponse(res, response, "You are logged out");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const terminateSession = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await authRepository.terminateSession(id);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const onlineUser = async (req: Request, res: Response) => {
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
        const result = await authRepository.onlineUser(dataTableRequest);
        return sendResponse(res, result, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const authController = {
    login,
    logout,
    onlineUser,
    terminateSession,
}

export default authController;