import jwt from "jsonwebtoken";
import UserModel from "../models/userModel.js";

export const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ message: "Unauthorized, token not found", success: false });
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user=await UserModel.findById(payload.id).select("-password");

    if(!user){
      return res
      .status(401)
      .json({ message: "User not found", success: false });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('JWT verification failed: ',error);
    return res
      .status(401)
      .json({ message: "Invalid token", success: false });
    
  }
};
