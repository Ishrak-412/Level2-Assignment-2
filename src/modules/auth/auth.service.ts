import { pool } from "../../config/db";
import { jwtHepler } from "../../utils/jwtHelper";
import { passwordHelper } from '../../utils/passwordHelper';
import type { IRegister, IUser } from "./auth.interface";

const register = async (payload: IRegister) => {
    const { name, email, password, role } = payload;

    if (!name || !email || !password) {
        const error = new Error("name, email and password are required")
        throw error;
    }

    if (role && role !== "attendee" && role !== "organizer") {
        const error = new Error("role must be either attendee or organizer")
        throw error;
    }

    const hashPassword = await passwordHelper.hashPassword(password)

    try {
        const result = await pool.query(
            `INSERT INTO users (name, email, password, role)
            VALUES ($1, $2, $3,COALESCE($4, 'attendee')) 
            RETURNING id, name, email, role, created_at, updated_at`,
            [name, email, hashPassword, role ?? null]);

        return result.rows[0];

    } catch (error: unknown) {
        throw new Error("Error occurred while registering user");
    }

}


const login = async (email: string, password: string) => {

    if (!email || !password) {
        const error = new Error("email and password are required")
        throw error;
    }


    const isUserExists = await pool.query<IUser>(`
        SELECT * FROM users WHERE email=$1
        `, [email])

    const user = isUserExists.rows[0];

    if (!user || !passwordHelper.compareHash(password, user.password)) {
        const error = new Error("invalid email or password")
        throw error;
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