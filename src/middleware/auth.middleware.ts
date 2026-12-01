import type { NextFunction, Request, RequestHandler, Response } from "express";
import { jwtHepler } from "../utils/jwtHelper";
import type { JwtPayload } from "jsonwebtoken";

const verifyToken: RequestHandler = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.'
        });
    }

    try {
        const decoded = jwtHepler.verifyToken(authHeader);

        req.user = decoded as JwtPayload;
        next(); 
        
    } catch (error) {
        
        throw new Error('Invalid or expired token');
    }

}

const authorizeRoles = (...roles: string[])  => {
    return (req: Request, res: Response, next: NextFunction )=>{
        if(!req.user || !roles.includes(req.user.role)){
            throw new Error('Forbidden: You do not have permission to access this resource');
        }
        next();
    }
} 

export const authMiddleware = {
    verifyToken,
    authorizeRoles
}