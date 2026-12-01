import { pool } from "../../config/db";
import { jwtHepler } from "../../utils/jwtHelper";
import { passwordHelper } from '../../utils/passwordHelper';
import type { IUser } from "./auth.interface";

const register = async (payload: IUser) => {

    const { name, email, password, role } = payload;
    const hashPassword = await passwordHelper.hashPassword(password)
    const result = await pool.query( `INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, $4) RETURNING *` , [name, email, hashPassword, role]);

    return result.rows[0]
}


const login = async (email: string, password: string) => {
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
        email: user.email,
        role: user.role
    })

    return { user, token };
}

export const authService = {
    register,
    login

}