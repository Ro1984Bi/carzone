import validator from "validator";
import UserModel from "../models/userModel.js";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// token function
const createToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined");
  return jwt.sign({ id: userId }, secret, { expiresIn: "1d" });
};

// signup
export const signup = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const emailRow = String(req.body.email || "").trim();
    const email = validator.normalizeEmail(emailRow) || emailRow.toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "All fields are required", success: false });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email", success: false });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
        success: false,
      });
    }

    const exist = await UserModel.findOne({ email }).lean();

    if (exist) {
      return res
        .status(400)
        .json({ message: "User already exists", success: false });
    }

    const newId = new mongoose.Types.ObjectId();
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new UserModel({
      _id: newId,
      name,
      email,
      password: hashedPassword,
    });
    await user.save();

    const token = createToken(newId.toString());

    return res.status(201).json({
      message: "Account created successfully",
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Signup error", error);
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "User already exists", success: false });
    }
    return res
      .status(500)
      .json({ message: "Internal server error", success: false });
  }
};

// login
export const login = async (req, res) => {
  try {
    const emailRow = String(req.body.email || "").trim();
      const email = validator.normalizeEmail(emailRow) || emailRow.toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "All fields are required", success: false });
    }

    const registeredUser = await UserModel.findOne({ email })
    if(!registeredUser){
      return res
      .status(401)
      .json({ message: "Wrong email or password", success: false });
    }

    const isMatch = await bcrypt.compare(password, registeredUser.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ message: "Wrong email or password", success: false });
    }

    const token=jwt.sign({id:registeredUser._id},process.env.JWT_SECRET,{expiresIn:"1d"});
    return res.status(200).json({
      message: "Login successful",
      success: true,
      token,
      user: {
        _id: registeredUser._id,
        name: registeredUser.name,
        email: registeredUser.email,
      },
    });

  } catch (error) {
    console.error("Login error", error);
    return res
      .status(500)
      .json({ message: "Internal server error", success: false });
  }
};