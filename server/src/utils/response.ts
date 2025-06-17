import { Response } from 'express';

export const sendResponse = <T>(
    res: Response,
    data?: T,
    message = 'Success',
    statusCode = 200
) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Accept", "application/json");

    res.status(statusCode).json({
        success: true,
        message,
        data,
    });
};

export const sendError = (
    res: Response,
    error: string,
    statusCode = 400
) => {
    res.status(statusCode).json({
        success: false,
        message: error,
    });
};
