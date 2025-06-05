import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import userRepository from '../repositories/userRepository';
import { sendError } from '../utils/response';

const secret = process.env.JWT_SECRET || 'your-default-secret-key';

interface AuthenticatedRequest extends Request {
    user?: any;
}

const veryfyToken = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];

        try {
            const decoded: any = jwt.verify(token, secret);

            // Find user in DB using decoded.id
            const user = await userRepository.findByID(decoded.id);
            if (!user) {
                res.status(404).json({ message: 'User not found' });
                return;
            }

            req.user = user; // Attach user data to request
            next();
        } catch (err: unknown) {
            if (err instanceof Error) {
                sendError(res, err.message, 403);
            }

            sendError(res, "Forbidden: unknown user", 403);
        }
    } else {
        sendError(res, 'Unauthorized: No token provided', 401);
    }
};

const generateToken = (id: string, email: string) => {
    const token = jwt.sign({ id, email }, secret, {
        expiresIn: `${24 * 3}h`
    });

    return token;
}

const middleware = {
    veryfyToken,
    generateToken,
}

export default middleware;
