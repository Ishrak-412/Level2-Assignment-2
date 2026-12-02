import type { NextFunction, Request, Response } from "express";

const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    let statusCode = 500;
    let errors: any[] = [];

    // Try to parse your existing JSON error messages
    try {
        const parsed = JSON.parse(err.message);

        if (Array.isArray(parsed)) {
            errors = parsed;
        } else {
            errors = [parsed];
        }

        statusCode = errors[0]?.statuscode || errors[0]?.statusCode || 500;

    } catch {
        errors = [
            {
                message: err.message || "Internal Server Error"
            }
        ];
    }

    res.status(statusCode).json({
        success: false,
        message: errors[0]?.message || "Something went wrong",
    });
};

export default globalErrorHandler;
