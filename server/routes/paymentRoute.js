import express from "express";
import { confimPayment, createCheckoutSession } from "../controllers/paymentController.js";

const paymentRoute = express.Router();

paymentRoute.post("/create-checkout-session", createCheckoutSession);
paymentRoute.get("/confirm-payment", confimPayment);

export default paymentRoute;