import jwt, { type JwtPayload } from "jsonwebtoken"
import config from "../config/env";

const generateToken = (payload: JwtPayload) => {
    return jwt.sign(payload, config.jwt_screet as string, { expiresIn: "7d" })
}

const verifyToken = (token : string) =>{
    return jwt.verify(token, config.jwt_screet as string)
}

export const jwtHepler = {
    generateToken,
    verifyToken
}