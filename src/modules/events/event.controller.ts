import type { RequestHandler } from "express";
import { eventService } from './event.service';

const createEvent: RequestHandler = async (req, res) => {

    if (!req.user) {
        throw new Error(JSON.stringify({
            statuscode: 401,
            message: "Access denied. No token provided."
        }));
    }

    const result = await eventService.createEvent(req.body, req.user.id);
    res.status(201).json({
        success: true,
        message: 'Event created successfully',
        data: result
    });
}

const getAllEvents: RequestHandler = async (req, res) => {
    const result = await eventService.getAllEvents();
    res.status(200).json({
        success: true,
        message: 'Events fetched successfully',
        data: result
    });

}

const getEventById: RequestHandler = async (req, res) => {

    const result = await eventService.getEventById(Number(req.params.id));
    res.status(200).json({
        success: true,
        message: 'Event fetched successfully',
        data: result
    });

}

const updateEvent: RequestHandler = async (req, res) => {

    console.log(req.user)
    if(!req.user){
        throw new Error(JSON.stringify({
            statuscode: 401,
            message: "Access denied. No token provided."
        }))
    }

    const result = await eventService.updateEvent(
        Number(req.params.id),
        req.body,
        req.user.id
    );

    res.status(200).json({
        success: true,
        message: "Event updated successfully",
        data: result
    })
}

const deleteEvent: RequestHandler = async (req, res) => {
    if (!req.user) {
        throw new Error(JSON.stringify({
            statuscode: 401,
            message: "Access denied. No token provided."
        }))
    }

    const result = await eventService.deleteEvent
        (Number(req.params.id), req.user.id);

    res.status(200).json({
        success: true,
        message: 'Event deleted successfully',
        data: result
    });
}

export const eventController = {
    createEvent,
    getAllEvents,
    getEventById,
    updateEvent,
    deleteEvent
}
