import { Request, Response } from "express";
import { sendError, sendResponse } from "../../utils/response";
import eventPesertaRepository, { savePesertaParams } from "../../repositories/eventPesertaRepository";
import { DataTableRequest } from "../../utils/datatable";

const getListPeserta = async (req: Request, res: Response) => {
    try {
        const dataTableRequest = req.body as DataTableRequest;
        const result = await eventPesertaRepository.list(dataTableRequest);
        return sendResponse(res, result, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const infoPeserta = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await eventPesertaRepository.info(id);

        return sendResponse(res, response, "Data Found");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const save = async (req: Request, res: Response) => {
    try {
        const reqBody: savePesertaParams = req.body;
        const response = await eventPesertaRepository.save(reqBody);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const remove = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await eventPesertaRepository.remove(id);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const updateGroupID = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await eventPesertaRepository.updateGroupID(id);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const getTeamMembers = async (req: Request, res: Response) => {
    try {
        const { id }: { id: string } = req.body;
        const response = await eventPesertaRepository.getTeamMembers(id);

        return sendResponse(res, response, "Data Loaded");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const saveTeamMembers = async (req: Request, res: Response) => {
    try {
        const { id, teamsId }: { id: string, teamsId: string[] } = req.body;
        const response = await eventPesertaRepository.saveTeamMembers(id, teamsId);

        return sendResponse(res, response, "Success");
    } catch (error: any) {
        if (error instanceof Error) {
            return sendError(res, error.message);
        }
        return sendError(res, 'An unknown error occurred');
    }
}

const eventPesertaControllers = {
    getListPeserta,
    infoPeserta,
    save,
    remove,
    updateGroupID,
    getTeamMembers,
    saveTeamMembers,
}

export default eventPesertaControllers;