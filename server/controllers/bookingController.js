import mongoose from "mongoose";
import path from "path";
import fs, { truncate } from "fs";

import CarModel from "../models/carModel.js";
import BookingModel from "../models/bookingModel.js";

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

const BLOCKING_STATUSES = ["pending", "active", "upcoming"];

const tryParseToJson = (v) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

const buildCarSummary = (src = {}) => {
  const id = src._id?.toString?.() || src.id || null;

  return {
    id,
    make: src.make,
    model: src.model || "",
    year: src.year ? Number(src.year) : null,
    dailyRate: src.dailyRate ? Number(src.dailyRate) : 0,
    seats: src.seats ? Number(src.seats) : 4,
    transmission: src.transmission,
    fuelType: src.fuelType,
    mileage: src.mileage ? Number(src.mileage) : 0,
    image: src.image || src.carImage || "",
  };
};

const deleteLocalFileIfExist = (filePath) => {
  if (!filePath) return;
  const filename = filePath.replace(/^\/uploads\//, "");
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.unlink(fullPath, (err) => {
    if (err) console.warn("Error deleting file:", fullPath, err);
  });
};

// create booking
export const createBooking = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    let {
      customer,
      email,
      phone,
      car,
      pickupDate,
      returnDate,
      amount,
      details,
      address,
      carImage,
    } = req.body;

    if (!customer || !email || !car || !pickupDate || !returnDate) {
      await session.abortTransaction();
      await session.endSession();
      return res
        .status(400)
        .json({ message: "Missing Request Key", success: false });
    }

    const pickupdate = new Date(pickupDate);
    const returndate = new Date(returnDate);

    if (
      Number.isNaN(pickupdate.getTime()) ||
      Number.isNaN(returndate.getTime()) ||
      pickupdate > returndate
    ) {
      await session.abortTransaction();
      await session.endSession();
      return res.status(400).json({ message: "Invalid Date", success: false });
    }

    // Resolve car summary (accepts ObjectId string, object, or stringified JSON)
    let carSummary = null;
    if (typeof car === "string" && /^[0-9a-fA-F]{24}$/.test(car)) {
      const carDoc = await CarModel.findById(car).session(session).lean();
      if (!carDoc) {
        await session.abortTransaction();
        session.endSession();
        return res
          .status(404)
          .json({ success: false, message: "Car not found" });
      }
      carSummary = buildCarSummary(carDoc);
    } else {
      const parsed = tryParseToJson(car) || car;
      carSummary = buildCarSummary(parsed);
      if (!carSummary.id) {
        await session.abortTransaction();
        session.endSession();
        return res
          .status(400)
          .json({ success: false, message: "Invalid car payload" });
      }
      const carExists = await CarModel.exists({ _id: carSummary.id }).session(
        session
      );
      if (!carExists) {
        await session.abortTransaction();
        session.endSession();
        return res
          .status(404)
          .json({ success: false, message: "Car not found" });
      }
    }

    const carId = carSummary.id;
    const overlappingCount = await BookingModel.countDocuments({
      "car.id": carId,
      status: { $in: BLOCKING_STATUSES },
      pickupDate: { $lte: returndate },
      returnDate: { $gte: pickupdate },
    }).session(session);

    if (overlappingCount > 0) {
      await session.abortTransaction();
      session.endSession();
      return res
        .status(409)
        .json({ success: false, message: "Car is not available" });
    }

    const bookingData = {
      userId: req?.user?.id || req.user?._id || null, // particular user
      customer,
      email,
      phone,
      car: carSummary,
      carImage: carImage || carSummary.image || "",
      pickupDate: pickup,
      returnDate: ret,
      amount: Number(amount || 0),
      details: tryParseToJson(details),
      address: tryParseToJson(address),
      paymentStatus: "pending",
      status: "pending",
    };

    const createdArray = await BookingModel.create([bookingData], { session });
    const createdBooking = createdArray[0];

    const bookingEntry = {
      bookingId: createdBooking._id,
      pickupDate: createdBooking.pickupDate,
      returnDate: createdBooking.returnDate,
      status: createdBooking.status,
    };

    await CarModel.findOneAndUpdate(
      carId,
      { $push: { bookings: bookingEntry } },
      { session }
    );
    await session.commitTransaction();
    await session.endSession();
    const saved = await BookingModel.findById(createdBooking._id).lean();

    return res.status(201).json({ success: true, data: saved });
  } catch (error) {
    await session.abortTransaction().catch(() => {});
    await session.endSession();
    console.error("Error creating booking", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// get all function
export const getAllBookings = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 12, 100);
    const search = req.query.search?.trim() || "";
    const status = req.query.status?.trim() || "";
    const carFilter = req.query.car?.trim() || "";
    const from = req.query.from ? new Date(req.query.from) : null;
    const to = req.query.to ? new Date(req.query.to) : null;

    const query = {};
    if (search) {
      const q = { $regex: search, $options: "i" };
      query.$or = [
        { customer: q },
        { email: q },
        { "car.make": q },
        { "car.model": q },
      ];
    }
    if (status) query.status = status;
    if (carFilter) {
      if (/^[0-9a-fA-F]{24}$/.test(carFilter)) query["car.id"] = carFilter;
      else
        query.$or = [
          ...(query.$or || []),
          { "car.make": { $regex: carFilter, $options: "i" } },
          { "car.model": { $regex: carFilter, $options: "i" } },
        ];
    }
    if (from || to) {
      query.pickupDate = {};
      if (from) query.pickupDate.$gte = from;
      if (to) query.pickupDate.$lte = to;
    }

    const totalCount = await BookingModel.countDocuments(query);
    const bookings = await BookingModel.find(query)
      .sort({ bookingDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.status(200).json({
      page,
      pageCount: Math.ceil(totalCount / limit),
      totalCount,
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

// get booking for user
export const getBookingForUser = async (req, res, next) => {
  try {
    if (!req.user || (!req.user.id && !req.user._id)) {
      return res.status(401).json({ message: "Unauthorized", success: false });
    }

    const userId = req.user.id || req.user._id;
    const bookings = await BookingModel.find({ userId })
      .sort({ bookingDate: -1 })
      .lean();

    return res.status(200).json({ success: true, data: bookings });
  } catch (error) {
    next(error);
  }
};

// update booking
export const updateBooking = async (req, res, next) => {
  try {
    const booking = await BookingModel.findById(req.params.id);
    if (!booking) {
      return res
        .status(404)
        .json({ message: "Booking not found", success: false });
    }

    // file handling
    if (req.file) {
      if (booking.carImage && booking.carImage.startsWith("/uploads/"))
        deleteLocalFileIfExist(booking.carImage);
      booking.carImage = `/uploads/${req.file.filename}`;
    } else if (req.body.carImage !== undefined) {
      if (
        req.body.carImage &&
        !String(req.body.carImage).startsWith("/uploads/") &&
        booking.carImage &&
        booking.carImage.startsWith("/uploads/")
      ) {
        deleteLocalFileIfExist(booking.carImage);
      }
      booking.carImage = req.body.carImage || booking.carImage;
    }

    const updatable = [
      "customer",
      "email",
      "phone",
      "car",
      "pickupDate",
      "returnDate",
      "bookingDate",
      "status",
      "amount",
      "details",
      "address",
    ];
    for (const f of updatable) {
      if (req.body[f] === undefined) continue;
      if (["pickupDate", "returnDate", "bookingDate"].includes(f))
        booking[f] = new Date(req.body[f]);
      else if (f === "amount") booking[f] = Number(req.body[f]);
      else if (f === "details" || f === "address")
        booking[f] = tryParseToJson(req.body[f]);
      else if (f === "car") {
        const c = tryParseToJson(req.body.car);
        if (c) {
          const summary = buildCarSummary(c);
          if (!summary.id && booking.car?.id) summary.id = booking.car.id;
          booking.car = summary;
        }
      } else booking[f] = req.body[f];
    }

    const updated = await booking.save();
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// update booking status
export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status)
      return res
        .status(400)
        .json({ message: "Status is required", success: false });

    const booking = await BookingModel.findById(req.params.id);
    if (!booking)
      return res
        .status(404)
        .json({ message: "Booking not found", success: false });

    booking.status = status;
    const updated = await booking.save();
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// delete booking
export const deleteBooking = async (req, res, next) => {
  try {
    const booking = await BookingModel.findById(req.params.id);
    if (!booking) {
      return res
        .status(404)
        .json({ message: "Booking not found", success: false });
    }

    if (booking.carImage && booking.carImage.startsWith("/uploads/"))
      deleteLocalFileIfExist(booking.carImage);

    await booking.remove();
    return res
      .status(200)
      .json({ message: "Booking deleted successfully", success: true });
      
  } catch (error) {
    next(error);
  }
};