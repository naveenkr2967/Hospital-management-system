import { Message } from "../models/messageSchema.js";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";

// -----------------------------------------
// Send a Message
// -----------------------------------------
export const sendMessage = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, message } = req.body;

  if (!firstName || !lastName || !email || !phone || !message) {
    return next(new ErrorHandler("Please fill the full form!", 400));
  }

  await Message.create({ firstName, lastName, email, phone, message });

  // FIX: 201 for resource creation
  res.status(201).json({
    success: true,
    message: "Message sent successfully!",
  });
});

// -----------------------------------------
// Get All Messages (Admin only)
// -----------------------------------------
export const getAllMessages = catchAsyncErrors(async (req, res, next) => {
  const messages = await Message.find();
  res.status(200).json({
    success: true,
    messages,
  });
});
