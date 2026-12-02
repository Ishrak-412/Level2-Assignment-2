import { pool } from "../../config/db";
import type { IEvent, IUpdateEvent } from "./event.interface";

const createEvent = async (payload: IEvent, organizer_id: number) => {

    const { title, description, category, date, location, total_seats, price } = payload;

    const errors: { field: string; message: string }[] = [];

    if (!title) errors.push({ field: "title", message: "Title is required" });
    if (!description) errors.push({ field: "description", message: "Description is required" });
    if (!category) errors.push({ field: "category", message: "Category is required" });
    if (!date) errors.push({ field: "date", message: "Date is required" });
    if (!location) errors.push({ field: "location", message: "Location is required" });
    if (total_seats === undefined || total_seats === null) {
        errors.push({ field: "total_seats", message: "Total seats is required" });
    } else if (typeof total_seats !== "number" || total_seats <= 0) {
        errors.push({ field: "total_seats", message: "Total seats must be greater than 0" });
    }
    if (price === undefined || price === null) {
        errors.push({ field: "price", message: "Price is required" });
    } else if (typeof price !== "number" || price < 0) {
        errors.push({ field: "price", message: "Price must be 0 or greater" });
    }

    if (errors.length > 0) {
        throw new Error(JSON.stringify({
            statuscode: 400,
            errors
        }));
    }

    const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)

        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *;
    `, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);


    return result.rows[0];
}

const getAllEvents = async () => {
    const result = await pool.query(`
         SELECT * FROM events ORDER BY created_at DESC       
         `);
    return result.rows;
}


const getEventById = async (event_id: number) => {

    if (Number.isNaN(event_id) || event_id <= 0) {
        throw new Error(JSON.stringify({
            statuscode: 400,
            message: "Invalid event id"
        }));
    }

    const result = await pool.query(
        `SELECT * FROM events WHERE id = $1`, [event_id]);

    const event = result.rows[0];
    if (!event) {
        throw new Error(JSON.stringify({
            statuscode: 404,
            message: "Event not found"
        }));
    }

    const organizerResult = await pool.query(
        `SELECT name, email FROM users WHERE id = $1`, [event.organizer_id]
    );

    return {
        ...event,
        organizer: organizerResult.rows[0] ?? null
    };
}

const updateEvent = async (event_id: number, payload: IUpdateEvent, user_id: number) => {

}


const deleteEvent = async (event_id: number, user_id: number) => {
    if (Number.isNaN(event_id) || event_id <= 0) {
        throw new Error(JSON.stringify({
            statuscode: 400,
            message: "Invalid event id"
        }));
    }

    const result = await pool.query(`
        SELECT * FROM events WHERE id = $1`, [event_id]);

    const event = result.rows[0];
    if (!event) {
        throw new Error(JSON.stringify({
            statuscode: 404,
            message: "Event not found."
        }));
    }
    if (Number(event.organizer_id) !== Number(user_id)) {
        throw new Error(JSON.stringify({
            statuscode: 403,
            message: "Forbidden: You do not own this event"
        }))
    }

    const confirmedResult = await pool.query(
        `SELECT COUNT(*)::INT AS count
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [event_id]
    );

    if (Number(confirmedResult.rows[0].count) > 0) {
        throw new Error(JSON.stringify({
            statuscode: 400,
            message: "Cannot delete event with confirmed bookings."
        }));
    }

    await pool.query(`DELETE FROM events WHERE id = $1`, [event_id]);
    return null
}

export const eventService = {
    createEvent,
    getAllEvents,
    getEventById,
    deleteEvent
}