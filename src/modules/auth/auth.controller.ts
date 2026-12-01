import type { RequestHandler } from "express";
import { authService } from "./auth.service";

const register: RequestHandler = async (req, res, next) => {
    try {
        const result = await authService.register(req.body)

        res.status(200).json({
            success: true,
            message: "User is registered successfully!!",
            data: result
        })

    } catch (error: any) {
        res.status(404).json({
            success: false,
            message: "User isn't registered successfully!!",
            data: error
        })
    }
}

const login: RequestHandler = async (req, res, next) => {
    try {

        const {email, password} = req.body;
        const { user, token } = await authService.login(email, password)

        res.status(200).json({
            success: true,
            message: "User is registered successfully!!",
            data: {
                user,
                token
            }
        })

    } catch (error: any) {
        res.status(404).json({
            success: false,
            message: "User isn't registered successfully!!",
            data: error
        })
    }
}

export const authController = {
    register,
    login
}