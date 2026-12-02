import express from 'express';
import cors from "cors"
import { authRoute } from './modules/auth/auth.route';
import eventRouter from './modules/events/event.route';
import bookingRouter from './modules/bookings/booking.route';
import globalErrorHandler from './middleware/globalErrorHandler';

const app = express()

app.use(cors({origin:"http://localhost:3000/"}))
app.use(express.json())
app.use(express.urlencoded({extended: true}))

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter)

app.use(globalErrorHandler)

export default app;