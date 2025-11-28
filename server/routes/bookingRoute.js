import express from "express";
import { authMiddleware } from "../middlewares/auth.js";
import { upload } from "../middlewares/uploads.js";
import { createBooking } from "../controllers/bookingController.js";
import {
  deleteBooking,
  getAllBookings,
  getBookingForUser,
  updateBooking,
  updateBookingStatus,
} from "../controllers/bookingController.js";

const bookingRoute = express.Router();

bookingRoute.post(
  "/",
  authMiddleware,
  upload.single("carImage"),
  createBooking
);
bookingRoute.get("/", getAllBookings);
bookingRoute.get("/my-bookings", getBookingForUser);
bookingRoute.put(
  "/:id",
  authMiddleware,
  upload.single("carImage"),
  updateBooking
);
bookingRoute.patch("/:id/status", updateBookingStatus);
bookingRoute.delete("/:id", deleteBooking);

export default bookingRoute;
