import type { NextFunction, Request, RequestHandler, Response } from "express";
import { jwtHepler } from "../utils/jwtHelper";
import type { JwtPayload } from "jsonwebtoken";
import type { AuthUser } from "../types/express";

const extractToken = (authHeader: string): string => {
    if( authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }
    return authHeader.trim();
}

const verifyToken: RequestHandler = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return next(res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.'
        }));
    }

    try {
        const token = extractToken(authHeader);

        if(!token) {
            return next(res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.'
            }));
        }
        const decoded = jwtHepler.verifyToken(token) as AuthUser;

        if(!decoded || !decoded.id || !decoded.role) {
            return next(res.status(401).json({
                success: false,
                message: '"Invalid or expired token"'
            }));
        }

        req.user = {
            id: decoded.id as number,
            role: decoded.role
        }
        next(); 
        
    } catch (error) {
        return next(res.status(401).json({
            success: false,
            message: 'Invalid or expired token'
        }));
    }

}

const authorizeRoles = (...roles: string[])  => {
    return (req: Request, res: Response, next: NextFunction )=>{
        if(!req.user || !roles.includes(req.user.role)){
            return next(res.status(403).json({
                success: false,
                message: 'Access denied. You do not have permission to perform this action.'
            }));
        }
        next();
    }
} 

export const authMiddleware = {
    verifyToken,
    authorizeRoles
}