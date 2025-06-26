import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { sendError } from '../utils/response';
import authRepository from '../repositories/authRepository';
import { ENV } from './env';
import { User } from '../domain/User';

const secret = ENV.JWT_SECRET;

interface AuthenticatedRequest extends Request {
    user?: any;
}

const verifyToken = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];

        try {
            const decoded: any = jwt.verify(token, secret as string);

            // Find user in DB using decoded.id
            const user = await authRepository.findByTokenAndID(token, decoded.id);

            req.user = user; // Attach user data to request
            next();
        } catch (err: unknown) {
            if (err instanceof Error) {
                sendError(res, err.message, 403);
                return
            }

            sendError(res, "Forbidden: unknown user", 403);
            return;
        }
    } else {
        sendError(res, 'Unauthorized: No token provided', 401);
        return;
    }
};

const generateToken = (id: string, email: string) => {
    const token = jwt.sign({ id, email }, secret as string, {
        expiresIn: `${24 * 3}h`
    });

    return token;
}

const getInfoByToken = async (req: Request): Promise<User> => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];

        try {
            const decoded: any = jwt.verify(token, secret as string);

            // Find user in DB using decoded.id
            const user = await authRepository.findByTokenAndID(token, decoded.id);

            return user;
        } catch (err: unknown) {
            if (err instanceof Error) {
                throw new Error(err?.message);
            }

            throw new Error("Unknown User");
        }
    } else {
        throw new Error("Unauthorized: No token provided");
    }
}

const middleware = {
    verifyToken,
    generateToken,
    getInfoByToken,
}

export default middleware;
