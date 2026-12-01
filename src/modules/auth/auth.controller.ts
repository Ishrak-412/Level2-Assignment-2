import type { RequestHandler } from "express";
import { authService } from "./auth.service";

const register: RequestHandler = async (req, res) => {
    const result = await authService.register(req.body)

    res.status(201).json({
        success: true,
        message: "User registered successfully.",
        data: result
    });
}

const login: RequestHandler = async (req, res) => {
    const { email, password } = req.body;
    const result = await authService.login(email, password)

    res.status(200).json({
        success: true,
        message: "Login successfully.",
        data: result
    });
}

export const authController = {
    register,
    login
}