import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const eventRouter = Router();

eventRouter.post(
    "/", authMiddleware.verifyToken,
    authMiddleware.authorizeRoles("organizer"),
    eventController.createEvent
);
eventRouter.get("/", eventController.getAllEvents);
eventRouter.get("/:id", eventController.getEventById);
eventRouter.patch(
    "/:id",
    authMiddleware.verifyToken,
    authMiddleware.authorizeRoles("organizer"),
    eventController.updateEvent
)

eventRouter.delete(
    "/:id",
    authMiddleware.verifyToken,
    eventController.deleteEvent
)

export default eventRouter;

