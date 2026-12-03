
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_screet: process.env.JWT_SCREET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d"
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.connection_string
});
var createTableQuery = `
      CREATE TABLE IF NOT EXISTS users(
          id SERIAL PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          email VARCHAR(150) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          role VARCHAR(25) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()

      );

      CREATE TABLE IF NOT EXISTS events(
          id SERIAL PRIMARY KEY,
          title VARCHAR(100) NOT NULL,
          description TEXT NOT NULL,
          category VARCHAR(255) NOT NULL,
          date TIMESTAMP NOT NULL,
          location VARCHAR(255) NOT NULL,
          total_seats INT NOT NULL CHECK (total_seats > 0),
          available_seats INT NOT NULL CHECK (available_seats >= 0 AND  available_seats <= total_seats),
          price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
          organizer_id INT NOT NULL REFERENCES users(id),
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()

      );

  CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      attendee_id INT NOT NULL REFERENCES users(id),
      tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
      total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
      status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')) ,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP 
   
);

`;
var initDB = async () => {
  try {
    await pool.query(createTableQuery);
    console.log("Database is connected");
  } catch (error) {
    console.log(error);
  }
};

// src/utils/jwtHelper.ts
import jwt from "jsonwebtoken";
var generateToken = (payload) => {
  return jwt.sign(
    payload,
    env_default.jwt_screet,
    { expiresIn: env_default.jwt_expires_in }
  );
};
var verifyToken = (token) => {
  return jwt.verify(token, env_default.jwt_screet);
};
var jwtHepler = {
  generateToken,
  verifyToken
};

// src/utils/passwordHelper.ts
import bcrypt from "bcrypt";
var hashPassword = async (plainPassword) => {
  return bcrypt.hash(plainPassword, 10);
};
var compareHash = async (plainPassword, hashPassword2) => {
  return await bcrypt.compare(plainPassword, hashPassword2);
};
var passwordHelper = {
  hashPassword,
  compareHash
};

// src/modules/auth/auth.service.ts
var register = async (payload) => {
  const { name, email, password, role } = payload;
  if (!name || !email || !password) {
    throw new Error(JSON.stringify({
      statuscode: 400,
      message: "Validation Error"
    }));
  }
  if (role && role !== "attendee" && role !== "organizer") {
    throw new Error(JSON.stringify({
      statuscode: 400,
      message: "Role must be attendee or organizer"
    }));
  }
  const hashPassword2 = await passwordHelper.hashPassword(password);
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
            VALUES ($1, $2, $3,COALESCE($4, 'attendee')) 
            RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashPassword2, role ?? null]
    );
    return result.rows[0];
  } catch (error) {
    if (error.code === "23505" && error.constraint === "users_email_key") {
      throw new Error(JSON.stringify({
        statuscode: 409,
        message: "Email already registered"
      }));
    }
    throw new Error(JSON.stringify({
      statuscode: 500,
      message: "Pick a proper role"
    }));
  }
};
var login = async (email, password) => {
  if (!email || !password) {
    throw new Error(JSON.stringify({
      statuscode: 400,
      message: "email and password are required"
    }));
  }
  const isUserExists = await pool.query(`
        SELECT * FROM users WHERE email=$1
        `, [email]);
  const user = isUserExists.rows[0];
  const isPasswordValid = user ? await passwordHelper.compareHash(password, user.password) : false;
  if (!user || !isPasswordValid) {
    throw new Error(JSON.stringify({
      statuscode: 401,
      message: "Invalid email or password"
    }));
  }
  const token = jwtHepler.generateToken({
    id: user.id,
    role: user.role
  });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  register,
  login
};

// src/modules/auth/auth.controller.ts
var register2 = async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully.",
    data: result
  });
};
var login2 = async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  res.status(200).json({
    success: true,
    message: "Login successfully.",
    data: result
  });
};
var authController = {
  register: register2,
  login: login2
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.register);
router.post("/login", authController.login);
var authRoute = router;

// src/modules/events/event.route.ts
import { Router as Router2 } from "express";

// src/modules/events/event.service.ts
var createEvent = async (payload, organizer_id) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const errors = [];
  if (!title) errors.push({ field: "title", message: "Title is required" });
  if (!description) errors.push({ field: "description", message: "Description is required" });
  if (!category) errors.push({ field: "category", message: "Category is required" });
  if (!date) errors.push({ field: "date", message: "Date is required" });
  if (!location) errors.push({ field: "location", message: "Location is required" });
  if (total_seats === void 0 || total_seats === null) {
    errors.push({ field: "total_seats", message: "Total seats is required" });
  } else if (typeof total_seats !== "number" || total_seats <= 0) {
    errors.push({ field: "total_seats", message: "Total seats must be greater than 0" });
  }
  if (price === void 0 || price === null) {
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
};
var getAllEvents = async () => {
  const result = await pool.query(`
         SELECT * FROM events ORDER BY created_at DESC       
         `);
  return result.rows;
};
var getEventById = async (event_id) => {
  if (Number.isNaN(event_id) || event_id <= 0) {
    throw new Error(JSON.stringify({
      statuscode: 400,
      message: "Invalid event id"
    }));
  }
  const result = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [event_id]
  );
  const event = result.rows[0];
  if (!event) {
    throw new Error(JSON.stringify({
      statuscode: 404,
      message: "Event not found"
    }));
  }
  const organizerResult = await pool.query(
    `SELECT name, email FROM users WHERE id = $1`,
    [event.organizer_id]
  );
  return {
    ...event,
    organizer: organizerResult.rows[0] ?? null
  };
};
var updateEvent = async (event_id, payload, user_id) => {
  if (Number.isNaN(event_id) || event_id <= 0) {
    throw new Error(JSON.stringify({
      statuscode: 400,
      message: "Invalid event id."
    }));
  }
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  const updates = {};
  for (const key of allowedFields) {
    if (payload[key] !== void 0) {
      updates[key] = payload[key];
    }
  }
  if (Object.keys(updates).length === 0) {
    throw new Error(JSON.stringify({
      statuscode: 400,
      message: "At least one updatable field is required"
    }));
  }
  if (updates.total_seats !== void 0) {
    if (typeof updates.total_seats !== "number" || updates.total_seats <= 0) {
      throw new Error(JSON.stringify({
        statuscode: 400,
        message: "Total seats must be greater than 0"
      }));
    }
  }
  if (updates.price !== void 0) {
    if (typeof updates.price !== "number" || updates.price < 0) {
      throw new Error(JSON.stringify({
        statuscode: 400,
        message: "Price must be 0 or greater"
      }));
    }
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [event_id]
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new Error(JSON.stringify({
        statuscode: 404,
        message: "Event not found"
      }));
    }
    if (Number(event.organizer_id) !== Number(user_id)) {
      throw new Error(JSON.stringify({
        statuscode: 403,
        message: "Forbidden: You do not own this event."
      }));
    }
    let availableSeats = event.available_seats;
    if (updates.total_seats !== void 0) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::INT AS sold
                 FROM bookings
                 WHERE event_id = $1 AND status = 'confirmed'`,
        [event_id]
      );
      const sold = Number(soldResult.rows[0].sold);
      const newAvailable = updates.total_seats - sold;
      if (newAvailable < 0) {
        throw new Error(JSON.stringify({
          statuscode: 400,
          message: "total_seats cannot be lower than tickets already sold"
        }));
      }
      availableSeats = newAvailable;
    }
    const setClauses = [];
    const values = [];
    let paramIndex = 1;
    for (const [key, value] of Object.entries(updates)) {
      setClauses.push(`${key} = $${paramIndex}`);
      values.push(value);
      paramIndex += 1;
    }
    if (updates.total_seats !== void 0) {
      setClauses.push(`available_seats = $${paramIndex}`);
      values.push(availableSeats);
      paramIndex += 1;
    }
    setClauses.push(`updated_at = NOW()`);
    values.push(event_id);
    const result = await client.query(
      `UPDATE events
            SET ${setClauses.join(", ")}
            WHERE id = $${paramIndex}
            RETURNING *`,
      values
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var deleteEvent = async (event_id, user_id) => {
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
    }));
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
  return null;
};
var eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent
};

// src/modules/events/event.controller.ts
var createEvent2 = async (req, res) => {
  if (!req.user) {
    throw new Error(JSON.stringify({
      statuscode: 401,
      message: "Access denied. No token provided."
    }));
  }
  const result = await eventService.createEvent(req.body, req.user.id);
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: result
  });
};
var getAllEvents2 = async (req, res) => {
  const result = await eventService.getAllEvents();
  res.status(200).json({
    success: true,
    message: "Events fetched successfully",
    data: result
  });
};
var getEventById2 = async (req, res) => {
  const result = await eventService.getEventById(Number(req.params.id));
  res.status(200).json({
    success: true,
    message: "Event fetched successfully",
    data: result
  });
};
var updateEvent2 = async (req, res) => {
  console.log(req.user);
  if (!req.user) {
    throw new Error(JSON.stringify({
      statuscode: 401,
      message: "Access denied. No token provided."
    }));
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
  });
};
var deleteEvent2 = async (req, res) => {
  if (!req.user) {
    throw new Error(JSON.stringify({
      statuscode: 401,
      message: "Access denied. No token provided."
    }));
  }
  const result = await eventService.deleteEvent(Number(req.params.id), req.user.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: result
  });
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getEventById: getEventById2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/middleware/auth.middleware.ts
var extractToken = (authHeader) => {
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return authHeader.trim();
};
var verifyToken2 = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next(res.status(401).json({
      success: false,
      message: "Access denied. No token provided."
    }));
  }
  try {
    const token = extractToken(authHeader);
    if (!token) {
      return next(res.status(401).json({
        success: false,
        message: "Access denied. No token provided."
      }));
    }
    const decoded = jwtHepler.verifyToken(token);
    if (!decoded || !decoded.id || !decoded.role) {
      return next(res.status(401).json({
        success: false,
        message: '"Invalid or expired token"'
      }));
    }
    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    next();
  } catch (error) {
    return next(res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    }));
  }
};
var authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to perform this action."
      }));
    }
    next();
  };
};
var authMiddleware = {
  verifyToken: verifyToken2,
  authorizeRoles
};

// src/modules/events/event.route.ts
var eventRouter = Router2();
eventRouter.post(
  "/",
  authMiddleware.verifyToken,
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
);
eventRouter.delete(
  "/:id",
  authMiddleware.verifyToken,
  eventController.deleteEvent
);
var event_route_default = eventRouter;

// src/modules/bookings/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/bookings/booking.service.ts
var createBooking = async (payload, user_id) => {
  const { event_id, tickets_booked } = payload;
  const error = [];
  if (event_id === void 0 || event_id === null) {
    error.push({ statuscode: 400, field: "event_id", message: "Event ID is required" });
  } else if (typeof event_id !== "number" || event_id <= 0) {
    error.push({ statuscode: 400, field: "event_id", message: "Event ID must be a positive number" });
  }
  if (tickets_booked === void 0 || tickets_booked === null) {
    error.push({ statuscode: 400, field: "tickets_booked", message: "Tickets booked is required" });
  } else if (typeof tickets_booked !== "number" || tickets_booked < 1) {
    error.push({ statuscode: 400, field: "tickets_booked", message: "Must book at least 1 ticket" });
  }
  if (error.length > 0) {
    throw new Error(JSON.stringify(error));
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [event_id]
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new Error(JSON.stringify([{ statuscode: 404, field: "event_id", message: "Event not found" }]));
    }
    if (Number(event.organizer_id) === user_id) {
      throw new Error(JSON.stringify([{ statuscode: 403, field: "event_id", message: "Organizers cannot book their own events" }]));
    }
    if (new Date(event.date) < /* @__PURE__ */ new Date()) {
      throw new Error(JSON.stringify([{ statuscode: 400, field: "event_id", message: "Cannot book tickets for past events" }]));
    }
    if (Number(event.available_seats) < tickets_booked) {
      throw new Error(JSON.stringify([{ statuscode: 400, field: "event_id", message: "Insufficient available seats for this event" }]));
    }
    const totalPrice = Number(event.price) * tickets_booked;
    await client.query(
      `UPDATE events
            SET available_seats = available_seats - $1,
                 updated_at = NOW()
             WHERE id = $2`,
      [tickets_booked, event_id]
    );
    const bookingResult = await client.query(
      `INSERT INTO bookings
              (event_id, attendee_id, tickets_booked, total_price, status)
                VALUES ($1, $2, $3, $4, 'confirmed') RETURNING *
            `,
      [event_id, user_id, tickets_booked, totalPrice.toFixed(2)]
    );
    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error2) {
    await client.query("ROLLBACK");
    throw error2;
  } finally {
    client.release();
  }
};
var getUserBookings = async (user_id) => {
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
  );
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at
  }));
};
var cancelBooking = async (booking_id, user_id) => {
  if (Number.isNaN(booking_id) || booking_id <= 0) {
    throw new Error(JSON.stringify([{ statuscode: 400, field: "booking_id", message: "Invalid booking id" }]));
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
      [booking_id]
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new Error(JSON.stringify([{ statuscode: 404, field: "booking_id", message: "Booking is not found" }]));
    }
    if (Number(booking.attendee_id) !== Number(user_id)) {
      throw new Error(JSON.stringify([{ statuscode: 403, field: "booking_id", message: "Forbidden: This booking belong to another user" }]));
    }
    if (booking.status === "cancelled") {
      throw new Error(JSON.stringify([{ statuscode: 409, field: "booking_id", message: "Booking is already cancelled" }]));
    }
    const eventResult = await client.query(
      `
                SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [booking.event_id]
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new Error(JSON.stringify([{ statuscode: 404, field: "event_id", message: "Event is not found" }]));
    }
    if (new Date(event.date) < /* @__PURE__ */ new Date()) {
      throw new Error(JSON.stringify([{ statuscode: 400, field: "event_started", message: "Cannot cancel booking after the event has started" }]));
    }
    await client.query(
      `UPDATE events
                SET available_seats = available_seats + $1,
                    updated_at = NOW()
                    WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    const updatedBooking = await client.query(
      `UPDATE bookings
                SET status = 'cancelled',
                    updated_at = NOW()
                    WHERE id = $1
                    RETURNING *`,
      [booking_id]
    );
    await client.query("COMMIT");
    return updatedBooking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking
};

// src/modules/bookings/booking.controller.ts
var createBooking2 = async (req, res) => {
  if (!req.user) {
    throw new Error(JSON.stringify({ statuscode: 401, message: "Access denied. No token provided." }));
  }
  const result = await bookingService.createBooking(req.body, req.user.id);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result
  });
};
var getUserBooking = async (req, res) => {
  if (!req.user) {
    throw new Error(JSON.stringify({
      statuscode: 401,
      message: "Access denied for you. No token provided."
    }));
  }
  const result = await bookingService.getUserBookings(req.user.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: result
  });
};
var cancelBooking2 = async (req, res) => {
  if (!req.user) {
    throw new Error(JSON.stringify({
      statuscode: 401,
      message: "Access denied. No token provided."
    }));
  }
  const result = await bookingService.cancelBooking(
    Number(req.params.id),
    req.user.id
  );
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result
  });
};
var bookingController = {
  createBooking: createBooking2,
  getUserBooking,
  cancelBooking: cancelBooking2
};

// src/modules/bookings/booking.route.ts
var bookingRouter = Router3();
bookingRouter.post(
  "/",
  authMiddleware.verifyToken,
  bookingController.createBooking
);
bookingRouter.get(
  "/",
  authMiddleware.verifyToken,
  bookingController.getUserBooking
);
bookingRouter.patch(
  "/:id/cancel",
  authMiddleware.verifyToken,
  bookingController.cancelBooking
);
var booking_route_default = bookingRouter;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let errors = [];
  try {
    const parsed = JSON.parse(err.message);
    if (Array.isArray(parsed)) {
      errors = parsed;
    } else {
      errors = [parsed];
    }
    statusCode = errors[0]?.statuscode || errors[0]?.statusCode || 500;
  } catch {
    errors = [
      {
        message: err.message || "Internal Server Error"
      }
    ];
  }
  res.status(statusCode).json({
    success: false,
    message: errors[0]?.message || "Something went wrong"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/app.ts
var app = express();
app.use(cors({ origin: "http://localhost:3000/" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get("/", (req, res) => {
  res.send("Hello World!");
});
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", event_route_default);
app.use("/api/v1/bookings", booking_route_default);
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = async () => {
  try {
    await initDB();
    app_default.listen(env_default.port, () => {
      console.log(`Example app listening on port ${env_default.port}`);
    });
  } catch (error) {
    console.log("Failed to run server", error);
  }
};
main();
//# sourceMappingURL=server.js.map