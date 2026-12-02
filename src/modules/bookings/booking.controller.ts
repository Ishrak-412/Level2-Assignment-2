import type { RequestHandler } from "express";
import { bookingService } from './booking.service';

const createBooking: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new Error(JSON.stringify({ statuscode: 401, message: "Access denied. No token provided." }))
    }
    const result = await bookingService.createBooking(req.body, req.user.id);

    res.status(201).json({
        success: true,
        message: "Tickets booked successfully",
        data: result,
    });
}

const getUserBooking: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new Error(JSON.stringify({
            statuscode: 401,
            message: "Access denied for you. No token provided."
        }))
    }

    const result = await bookingService.getUserBookings(req.user.id);

    res.status(200).json({
        success: true,
        message: "Bookings retrieved successfully",
        data: result,
    })
}


const cancelBooking: RequestHandler = async (req, res) => {
    if(!req.user){
        throw new Error(JSON.stringify({
            statuscode: 401,
            message: "Access denied. No token provided."
        }))
    }

    const result = await bookingService.cancelBooking(
        Number(req.params.id),
        req.user.id
    )

    res.status(200).json({
        success: true,
        message: "Booking cancelled successfully",
        data: result,
    })
}

export const bookingController = {
    createBooking,
    getUserBooking,
    cancelBooking
}