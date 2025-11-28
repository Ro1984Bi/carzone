import express from "express";
import cors from "cors";
import "dotenv/config";
import path from "path";
import helmet from "helmet";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";
import authRoute from "./routes/userRoute.js";
import carRouter from "./routes/carRoute.js";
import bookingRoute from "./routes/bookingRoute.js";
import paymentRoute from "./routes/paymentRoute.js";

const app = express();
const PORT = process.env.PORT || 4000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// middlewares
app.use(cors());
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
  },
  express.static(path.join(process.cwd(), "uploads"))
);

// routes
app.use("/api/auth", authRoute);
app.use("/api/cars", carRouter);
app.use("/api/bookings", bookingRoute);
app.use("/api/payments", paymentRoute);

// listen
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  connectDB();
});
