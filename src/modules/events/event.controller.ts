import type { RequestHandler } from "express";
import { eventService } from './event.service';

const createEvent: RequestHandler = async (req, res) => {

    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.'
        });
    }

    const result = await eventService.createEvent(req.body, req.user.id);
    res.status(201).json({
        success: true,
        message: 'Event created successfully',
        data: result
    });
}

const getAllEvents: RequestHandler = async (req, res) => {
    try {
        const result = await eventService.getAllEvents();
        res.status(200).json({
            success: true,
            message: 'Events fetched successfully',
            data: result
        });
    } catch (error: unknown) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch events',
            error: (error as Error).message
        });
    }
}

const getEventById: RequestHandler = async (req, res) => {
    try {
        const result = await eventService.getEventById(Number(req.params.id));
        res.status(200).json({
            success: true,
            message: 'Event fetched successfully',
            data: result
        });
    } catch (error: unknown) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch event',
            error: (error as Error).message
        });
    }
}

const deleteEvent: RequestHandler = async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.'
        });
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
    deleteEvent
}
