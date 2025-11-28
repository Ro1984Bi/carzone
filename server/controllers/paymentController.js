import Stripe from "stripe";
import "dotenv/config";
import BookingModel from "../models/bookingModel.js";

const CLIENT_URL = process.env.CLIENT_URL;

const getStripe = () => {
  const stripeKey = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!stripeKey) {
    throw new Error("Stripe secret key not found");
  }
  return new Stripe(stripeKey);
};

// Create a booking by a payment done
export const createCheckoutSession = async (req, res) => {
  try {
    if (!req.body) {
      return res
        .status(400)
        .json({ message: "Missing Request Key", success: false });
    }

    const {
      userId,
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

    // Basic validation
    const total = Number(amount);
    if (!total || Number.isNaN(total) || total <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid amount" });
    }
    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email required" });
    }
    if (!pickupDate || !returnDate) {
      return res.status(400).json({
        success: false,
        message: "pickupDate and returnDate required",
      });
    }

    const pd = new Date(pickupDate);
    const rd = new Date(returnDate);
    if (Number.isNaN(pd.getTime()) || Number.isNaN(rd.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid dates" });
    }
    if (rd < pd) {
      return res.status(400).json({
        success: false,
        message: "returnDate must be same or after pickupDate",
      });
    }

    // Parse car field safely
    let carField = car;
    if (typeof car === "string") {
      try {
        carField = JSON.parse(car);
      } catch {
        carField = { name: car };
      }
    }

    // Create booking (pending)
    const booking = await BookingModel.create({
      userId: userId,
      customer: String(customer ?? ""),
      email: String(email ?? ""),
      phone: String(phone ?? ""),
      car: carField ?? {},
      carImage: String(carImage ?? ""),
      pickupDate: pd,
      returnDate: rd,
      amount: total,
      paymentStatus: "pending",
      details:
        typeof details === "string" ? JSON.parse(details) : details || {},
      address:
        typeof address === "string" ? JSON.parse(address) : address || {},
      status: "pending",
      currency: "INR",
    });

    // Get Stripe instance
    let stripe;
    try {
      stripe = getStripe();
    } catch (e) {
      await BookingModel.findByIdAndDelete(booking._id).catch(() => {});
      return res.status(500).json({
        success: false,
        error: e.message,
        message: "Payment gateway error",
      });
    }

    // Create Stripe checkout session
    let session;
    try {
      session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        customer_email: email || undefined,
        line_items: [
          {
            price_data: {
              currency: "inr",
              product_data: {
                name:
                  (carField && (carField.name || carField.title)) ||
                  "Car Rental",
                description: `Rental ${pickupDate} → ${returnDate}`,
              },
              unit_amount: Math.round(total * 100),
            },
            quantity: 1,
          },
        ],
        success_url: `${CLIENT_URL}/success?session_id={CHECKOUT_SESSION_ID}&payment_status=success`,
        cancel_url: `${CLIENT_URL}/cancel?payment_status=cancel`,
        metadata: {
          bookingId: booking._id.toString(),
          userId: String(userId ?? ""),
          carId: String((carField && (carField.id || carField._id)) || ""),
          pickupDate: String(pickupDate || ""),
          returnDate: String(returnDate || ""),
        },
      });
    } catch (stripeError) {
      await BookingModel.findByIdAndDelete(booking._id).catch(() => {});
      return res.status(500).json({
        success: false,
        error: stripeError.message || String(stripeError),
        message: "Failed to create checkout session",
      });
    }

    // Save session info to booking
    booking.sessionId = session.id;
    booking.stripeSession = {
      id: session.id,
      url: session.url || null,
    };

    // Save booking with Stripe data
    try {
      await booking.save();
      return res.status(200).json({
        success: true,
        url: session.url,
        id: session.id,
        bookingId: booking._id,
      });
    } catch (error) {
      console.error("Error saving booking:", error);
      await BookingModel.findByIdAndDelete(booking._id).catch(() => {});
      return res.status(500).json({
        success: false,
        message: "Failed to save booking",
        error: error.message,
      });
    }
  } catch (error) {
    console.error("Checkout session error:", error);
    return res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to create checkout session",
    });
  }
};

//successful payment
export const confimPayment = async (req, res) => {
  try {
    const { session_id } = req.query;
    if (!session_id)
      return res
        .status(400)
        .json({ success: false, message: "Missing session id" });

    let stripe;
    try {
      stripe = getStripe();
    } catch (e) {
      return res.status(500).json({
        success: false,
        error: e.message,
        message: "Payment gateway error",
      });
    }

    const session = await stripe.checkout.sessions.retrieve(session_id);
    if (!session)
      return res
        .status(400)
        .json({ success: false, message: "Invalid session id" });

    if (session.payment_status !== "paid") {
      return res.status(400).json({
        success: false,
        message: `Payment not completed. status: ${session.payment_status}`,
      });
    }
    const bookingId = session.metadata?.bookingId;

    let order = null;
    if (bookingId) {
      order = await BookingModel.findByIdAndUpdate(
        bookingId,
        {
          paymentStatus: "paid",
          status: "active",
          paymentIntentId: session.payment_intent || "",
          paymentDetails: {
            amount_total: session.amount_total || null,
            currency: session.currency || null,
          },
        },
        { new: true }
      );
    }
    if (!order) {
      order = await BookingModel.findOneAndUpdate(
        { sessionId: session._id },
        {
          paymentStatus: "paid",
          status: "active",
          paymentIntentId: session.payment_intent || "",
          paymentDetails: {
            amount_total: session.amount_total || null,
            currency: session.currency || null,
          },
        },
        { new: true }
      );
    }
    if (!order)
      return res.status(404).json({
        success: false,
        message: "Booking not found for this session",
        session,
      });

    return res.status(200).json({
      success: true,
      message: "Payment confirmed",
      order,
    });
  } catch (error) {
    console.error("Error confirming payment:", error);
    return res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to confirm payment",
    });
  }
};
