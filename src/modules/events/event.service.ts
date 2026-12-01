import { pool } from "../../config/db";
import type { IEvent } from "./event.interface";

const createEvent = async (payload: IEvent) => {

    const { title, description, category, date, location, total_seats, available_seats, price } = payload;
    const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *;
    `, [title, description, category, date, location, total_seats, available_seats, price]);


    return result.rows[0];
}

const getAllEvents = async () => {
    try {
        const result = await pool.query(`
            SELECT events.*,
            users.name AS organizer_name,
            users.email AS organizer_email
            FROM events
            INNER JOIN users
            ON events.organizer_id = users.id           
             `);
        return result.rows;
    } catch (error) {
        throw new Error("Failed to fetch events");
    }
}

const getEventById = async (event_id: number) => {
    try {
        const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [event_id]);
        return result.rows[0];
    } catch (error) {
        throw new Error("Failed to fetch event");
    }
}



export const eventService = {
    createEvent,
    getAllEvents,
    getEventById
}