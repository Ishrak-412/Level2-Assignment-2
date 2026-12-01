import type { RequestHandler } from "express";
import { eventService } from "./event.service";

const createEvent: RequestHandler = async (req, res) => {
    try {
        const result = await eventService.createEvent(req.body);
        res.status(201).json({
            success: true,
            message: 'Event created successfully',
            data: result
        });
    }catch (error: unknown) {
        res.status(500).json({
            success: false,
            message: 'Failed to create event',
            error: (error as Error).message
        });
    }
}


export const eventController = {
    createEvent
}