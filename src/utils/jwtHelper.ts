import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken"
import config from "../config/env";

const generateToken = (payload: JwtPayload) => {
    return jwt.sign(payload, config.jwt_screet as string,
        { expiresIn: config.jwt_expires_in }    as SignOptions
    )
}

    const verifyToken = (token: string) => {
        return jwt.verify(token, config.jwt_screet as string)
    }

    export const jwtHepler = {
        generateToken,
        verifyToken
    }