import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const eventRouter = Router();

eventRouter.post("/", authMiddleware.verifyToken, authMiddleware.authorizeRoles("organizer"), eventController.createEvent);


export default eventRouter;