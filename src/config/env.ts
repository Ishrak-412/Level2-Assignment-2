import dotenv from 'dotenv';
import path from 'path';

dotenv.config({
    path: path.join(process.cwd(),".env")
})


const config = {
    port: process.env.PORT,
    connection_string: process.env.DATABASE_URL,
    jwt_screet: process.env.JWT_SCREET
}

export default config;