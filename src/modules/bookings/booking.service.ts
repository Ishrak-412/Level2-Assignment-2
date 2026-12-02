import { pool } from "../../config/db";
import type { ICreateBooking } from "./booking.interface";


const createBooking = async (
    payload: ICreateBooking,
    user_id: number
) => {
    const { event_id, tickets_booked } = payload;

    const error: { statuscode: number, field: string, message: string }[] = [];

    if (event_id === undefined || event_id === null) {
        error.push({ statuscode: 400, field: "event_id", message: "Event ID is required" });
    }
    else if (typeof event_id !== "number" || event_id <= 0) {
        error.push({ statuscode: 400, field: "event_id", message: "Event ID must be a positive number" });
    }

    if (tickets_booked === undefined || tickets_booked === null) {
        error.push({ statuscode: 400, field: "tickets_booked", message: "Tickets booked is required" });
    }
    else if (typeof tickets_booked !== "number" || tickets_booked < 1) {
        error.push({ statuscode: 400, field: "tickets_booked", message: "Must book at least 1 ticket" });
    }

    if (error.length > 0) {
        throw new Error(JSON.stringify(error));
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const eventResult = await client.query(
            `SELECT * FROM events WHERE id = $1 FOR UPDATE`, [event_id]
        );

        const event = eventResult.rows[0];
        if (!event) {
            throw new Error(JSON.stringify([{ statuscode: 404, field: "event_id", message: "Event not found" }]));
        }

        if (Number(event.organizer_id) === user_id) {
            throw new Error(JSON.stringify([{ statuscode: 403, field: "event_id", message: "Organizers cannot book their own events" }]));
        }
        if (new Date(event.date) < new Date()) {
            throw new Error(JSON.stringify([{ statuscode: 400, field: "event_id", message: "Cannot book tickets for past events" }]));
        }
        if (Number(event.available_seats) < tickets_booked) {
            throw new Error(JSON.stringify([{ statuscode: 400, field: "event_id", message: "Insufficient available seats for this event" }]))
        }

        const totalPrice = Number(event.price) * tickets_booked;

        await client.query(
            `UPDATE events
            SET available_seats = available_seats - $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [tickets_booked, event_id]
        )

        const bookingResult = await client.query(
            `INSERT INTO bookings
              (event_id, attendee_id, tickets_booked, total_price, status)
                VALUES ($1, $2, $3, $4, 'confirmed') RETURNING *
            `, [event_id, user_id, tickets_booked, totalPrice.toFixed(2)]
        )

        await client.query("COMMIT");
        return bookingResult.rows[0]



    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release()
    }

}


const getUserBookings = async (user_id: number) => {
    const result = await pool.query(
        `SELECT
            b.id,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at,
            e.id AS event_id,
            e.title AS event_title,
            e.date AS event_date,
            e.location AS event_location
         FROM bookings b
         INNER JOIN events e ON b.event_id = e.id
         WHERE b.attendee_id = $1
         ORDER BY b.created_at DESC`,
        [user_id]
    )
    return result.rows.map((row) => ({
        id: row.id,
        event: {
            id: row.event_id,
            title: row.event_title,
            date: row.event_date,
            location: row.event_location,
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
    }));

}

const cancelBooking = async (booking_id: number, user_id: number) => {
    if (Number.isNaN(booking_id) || booking_id <= 0) {
        throw new Error(JSON.stringify([{ statuscode: 400, field: "booking_id", message: "Invalid booking id" }]))
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const bookingResult = await client.query(
            `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
            [booking_id]
        )

        const booking = bookingResult.rows[0];
        if (!booking) {
            throw new Error(JSON.stringify([{ statuscode: 404, field: "booking_id", message: "Booking is not found" }]))
        }

        if (Number(booking.attendee_id) !== Number(user_id)) {
            throw new Error(JSON.stringify([{ statuscode: 403, field: "booking_id", message: "Forbidden: This booking belong to another user" }]))
        }

        if (booking.status === 'cancelled') {
            throw new Error(JSON.stringify([{ statuscode: 409, field: "booking_id", message: "Booking is already cancelled" }]))
        }

        const eventResult = await client.query(`
                SELECT * FROM events WHERE id = $1 FOR UPDATE`,
            [booking.event_id]
        );

        const event = eventResult.rows[0];
        if (!event) {
            throw new Error(JSON.stringify([{ statuscode: 404, field: "event_id", message: "Event is not found" }]))
        }
        if (new Date(event.date) < new Date()) {
            throw new Error(JSON.stringify([{ statuscode: 400, field: "event_started", message: "Cannot cancel booking after the event has started" }]))
        }

        await client.query(
            `UPDATE events
                SET available_seats = available_seats + $1,
                    updated_at = NOW()
                    WHERE id = $2`,
            [booking.tickets_booked, booking.event_id]
        )

        const updatedBooking = await client.query(
            `UPDATE bookings
                SET status = 'cancelled',
                    updated_at = NOW()
                    WHERE id = $1
                    RETURNING *`
            ,
            [booking_id]
        );

        await client.query("COMMIT");
        return updatedBooking.rows[0];

    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release()
    }
}

export const bookingService = {
    createBooking,
    getUserBookings,
    cancelBooking
}