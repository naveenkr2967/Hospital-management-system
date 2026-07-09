import jwt from "jsonwebtoken";
import { User } from "../models/userSchema.js";
import { catchAsyncErrors } from "./catchAsyncErrors.js";
import ErrorHandler from "./errorMiddleware.js";

export const isAdminAuthenticated = catchAsyncErrors(async (req, res, next) => {
  const token = req.cookies.adminToken;

  // FIX: Use 401 (Unauthorized) instead of 400 for missing auth
  if (!token) {
    return next(new ErrorHandler("Admin not authenticated!", 401));
  }

  // FIX: Wrap jwt.verify in try/catch — it throws synchronously on bad tokens
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch (err) {
    return next(new ErrorHandler("Invalid or expired token, please log in again!", 401));
  }

  // FIX: Check if user actually exists (could be deleted after token was issued)
  req.user = await User.findById(decoded.id);
  if (!req.user) {
    return next(new ErrorHandler("User not found!", 404));
  }

  if (req.user.role !== "Admin") {
    return next(
      new ErrorHandler(
        `${req.user.role} is not authorized to access this resource!`,
        403
      )
    );
  }

  next();
});

export const isPatientAuthenticated = catchAsyncErrors(async (req, res, next) => {
  const token = req.cookies.patientToken;

  // FIX: Use 401 (Unauthorized) instead of 400
  if (!token) {
    return next(new ErrorHandler("Please log in to continue!", 401));
  }

  // FIX: Wrap jwt.verify in try/catch
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch (err) {
    return next(new ErrorHandler("Invalid or expired token, please log in again!", 401));
  }

  // FIX: Check if user actually exists
  req.user = await User.findById(decoded.id);
  if (!req.user) {
    return next(new ErrorHandler("User not found!", 404));
  }

  if (req.user.role !== "Patient") {
    return next(
      new ErrorHandler(
        `${req.user.role} is not authorized to access this resource!`,
        403
      )
    );
  }

  next();
});
