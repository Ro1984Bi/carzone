import CarModel from "../models/carModel.js";
import path from "path";
import fs from "fs";

export const createCar = async (req, res, next) => {
  try {
    const {
      make,
      model,
      dailyRate,
      category,
      description,
      year,
      color,
      seats,
      transmission,
      fuelType,
      mileage,
      status,
    } = req.body;

    if (!make || !model || !dailyRate) {
      return res.status(400).json({
        message: "Make, model and daily rate are required",
        success: false,
      });
    }

    let imageFilename = req.body.image || "";
    if (req.file) {
      imageFilename = req.file.filename;
    }

    const car = new CarModel({
      make,
      model,
      year: year ? Number(year) : undefined,
      color: color || "",
      category: category || "Sedan",
      seats: seats ? Number(seats) : 4,
      transmission: transmission || "Automatic",
      fuelType: fuelType || "Gasoline",
      mileage: mileage ? Number(mileage) : 0,
      dailyRate: Number(dailyRate),
      status: status || "available",
      image: imageFilename || "",
      description: description || "",
    });

    const savedCar = await car.save();

    return res.status(201).json({
      message: "Car created successfully",
      success: true,
      data: savedCar,
    });
  } catch (error) {
    next(error);
  }
};

// get all cars
export const getAllCars = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 12;
    const search = req.query.search || "";
    const category = req.query.category || "";
    const status = req.query.status || "";

    const query = {};
    if (search) {
      query.$or = [
        { make: { $regex: search, $options: "i" } },
        { model: { $regex: search, $options: "i" } },
        { color: { $regex: search, $options: "i" } },
      ];
    }

    if (category) query.category = category;
    if (status) query.status = status;

    const totalCount = await CarModel.countDocuments(query);
    const cars = await CarModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const carAvailable = cars.map((c) => {
      const plain = c.toObject ? c.toObject() : c;
      plain.availability = c.getAvailabilitySummary()
      return plain;
    });
    res.json({
      page,
      pageCount: Math.ceil(totalCount / limit),
      totalCount,
      data: carAvailable,
    });
  } catch (error) {
    next(error);
  }
};

// get car by id
export const getCarById = async (req, res, next) => {
  try {
    const car = await CarModel.findById(req.params.id);
    if (!car) {
      return res.status(404).json({ message: "Car not found", success: false });
    }

    const plain = car.toObject();
    plain.availability = car.getAvailabilitySummary()
    return res.status(200).json(plain);
  } catch (error) {
    next(error);
  }
};

//  car update
export const updateCar = async (req, res, next) => {
  try {
    const car = await CarModel.findById(req.params.id);
    if (!car) {
      return res.status(404).json({ message: "Car not found", success: false });
    }

    if (req.file) {
      if (car.image) {
        const oldPath = path.join(process.cwd(), "uploads", car.image);
        fs.unlink(oldPath, (err) => {
          if (err) console.warn("Error deleting file:", err);
        });
      }
      car.image = req.file.filename;
    } else if (req.body.image !== undefined) {
      if (!req.body.image && car.image) {
        const oldPath = path.join(process.cwd(), "uploads", car.image);
        fs.unlink(oldPath, (err) => {
          if (err) console.warn("Error deleting file:", err);
        });
        car.image = "";
      }
    }
    const fields = [
      "make",
      "model",
      "year",
      "color",
      "category",
      "seats",
      "transmission",
      "fuelType",
      "mileage",
      "dailyRate",
      "status",
      "description",
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (["year", "seats", "mileage", "dailyRate"].includes(field))
          car[field] = Number(req.body[field]);
        else car[field] = req.body[field];
      }
    });

    const updatedCar = await car.save();
    return res.status(200).json({
      message: "Car updated successfully",
      success: true,
      data: updatedCar,
    });
  } catch (error) {
    next(error);
  }
};

// delete car
export const deleteCar = async (req, res, next) => {
  try {
    const car = await CarModel.findByIdAndDelete(req.params.id);
    if (!car) {
      return res.status(404).json({ message: "Car not found", success: false });
    }
    if (car.image) {
      const oldPath = path.join(process.cwd(), "uploads", car.image);
      fs.unlink(oldPath, (err) => {
        if (err) console.warn("Error deleting file:", err);
      });
    }
    return res
      .status(200)
      .json({ message: "Car deleted successfully", success: true });
  } catch (error) {
    next(error);
  }
};
