import { pool } from "../../config/db";
import { jwtHepler } from "../../utils/jwtHelper";
import { passwordHelper } from '../../utils/passwordHelper';
import type { IRegister, IUser } from "./auth.interface";

const register = async (payload: IRegister) => {
    const { name, email, password, role } = payload;

    if (!name || !email || !password) {
        throw new Error(JSON.stringify({
            statuscode: 400,
            message: "Validation Error"
        }))
    }

    if (role && role !== "attendee" && role !== "organizer") {
        throw new Error(JSON.stringify({
            statuscode: 400,
            message: "Role must be attendee or organizer"
        }))
    }

    const hashPassword = await passwordHelper.hashPassword(password)

    try {
        const result = await pool.query(
            `INSERT INTO users (name, email, password, role)
            VALUES ($1, $2, $3,COALESCE($4, 'attendee')) 
            RETURNING id, name, email, role, created_at, updated_at`,
            [name, email, hashPassword, role ?? null]);

        return result.rows[0];

    } catch (error: any) {

        if (error.code === "23505" && error.constraint === "users_email_key") {
            throw new Error(JSON.stringify({
                statuscode: 409,
                message: "Email already registered"
            }));
        }

         throw new Error(JSON.stringify({
            statuscode: 500,
            message: "Pick a proper role"
        }));

    }
}

const login = async (email: string, password: string) => {

    if (!email || !password) {
        throw new Error(JSON.stringify({
            statuscode: 400,
            message: "email and password are required"
        }))

    }

    const isUserExists = await pool.query<IUser>(`
        SELECT * FROM users WHERE email=$1
        `, [email])

    const user = isUserExists.rows[0];

    const isPasswordValid = user ? await passwordHelper.compareHash(password, user.password) : false;

    if (!user || !isPasswordValid) {
        throw new Error(JSON.stringify({
            statuscode: 401,
            message: "Invalid email or password"
        }))

    }

    const token = jwtHepler.generateToken({
        id: user.id,
        role: user.role
    })

    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
}

export const authService = {
    register,
    login

}