import type { RequestHandler } from "express";
import { eventService } from './event.service';

const createEvent: RequestHandler = async (req, res) => {
    try {
        const result = await eventService.createEvent(req.body);
        res.status(201).json({
            success: true,
            message: 'Event created successfully',
            data: result
        });
    } catch (error: unknown) {
        res.status(500).json({
            success: false,
            message: 'Failed to create event',
            error: (error as Error).message
        });
    }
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




export const eventController = {
    createEvent,
    getAllEvents,
    getEventById
}