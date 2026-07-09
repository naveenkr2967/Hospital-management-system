import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { User } from "../models/userSchema.js";
import { generateToken } from "../utils/jwtToken.js";
import cloudinary from "cloudinary";

// -----------------------------------------
// Register a new Patient
// -----------------------------------------
export const patientRegister = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, password, gender, aadhar, dob, role } =
    req.body;

  if (
    !firstName || !lastName || !email || !phone ||
    !password || !gender || !aadhar || !dob || !role
  ) {
    return next(new ErrorHandler("Please fill the full form!", 400));
  }

  let user = await User.findOne({ email });
  if (user) {
    return next(
      new ErrorHandler("User already registered with this email!", 400)
    );
  }

  user = await User.create({
    firstName, lastName, email, phone,
    password, gender, dob, aadhar, role,
  });

  // FIX: 201 for resource creation
  generateToken(user, "User Registered Successfully!", 201, res);
});

// -----------------------------------------
// Login
// -----------------------------------------
export const login = catchAsyncErrors(async (req, res, next) => {
  const { email, password, confirmPassword, role } = req.body;

  if (!email || !password || !confirmPassword || !role) {
    return next(new ErrorHandler("Please provide all details!", 400));
  }

  if (password !== confirmPassword) {
    return next(
      new ErrorHandler("Password and Confirm Password do not match!", 400)
    );
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return next(new ErrorHandler("Invalid email or password!", 401));
  }

  const isPasswordMatched = await user.comparePassword(password);
  if (!isPasswordMatched) {
    return next(new ErrorHandler("Invalid email or password!", 401));
  }

  if (role !== user.role) {
    return next(new ErrorHandler("User with this role not found!", 403));
  }

  generateToken(user, "User Logged In Successfully!", 200, res);
});

// -----------------------------------------
// Add New Admin
// -----------------------------------------
export const addNewAdmin = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, password, gender, aadhar, dob } =
    req.body;

  if (
    !firstName || !lastName || !email || !phone ||
    !password || !gender || !aadhar || !dob
  ) {
    return next(new ErrorHandler("Please fill the full form!", 400));
  }

  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(
      new ErrorHandler(
        `${isRegistered.role} with this email already exists!`,
        400
      )
    );
  }

  await User.create({
    firstName, lastName, email, phone,
    password, gender, aadhar, dob,
    role: "Admin",
  });

  // FIX: 201 for resource creation
  res.status(201).json({
    success: true,
    message: "New Admin Registered Successfully!",
  });
});

// -----------------------------------------
// Get All Doctors
// -----------------------------------------
export const getAllDoctors = catchAsyncErrors(async (req, res, next) => {
  const doctors = await User.find({ role: "Doctor" });
  res.status(200).json({
    success: true,
    doctors,
  });
});

// -----------------------------------------
// Get Logged-in User Details
// -----------------------------------------
export const getUserDetails = catchAsyncErrors(async (req, res, next) => {
  const user = req.user;
  res.status(200).json({
    success: true,
    user,
  });
});

// -----------------------------------------
// Logout Admin
// -----------------------------------------
export const logoutAdmin = catchAsyncErrors(async (req, res, next) => {
  res
    .status(200)
    .cookie("adminToken", "", {
      httpOnly: true,
      expires: new Date(Date.now()),
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .json({
      success: true,
      message: "Admin Logged Out Successfully!",
    });
});

// -----------------------------------------
// Logout Patient
// -----------------------------------------
export const logoutPatient = catchAsyncErrors(async (req, res, next) => {
  res
    .status(200)
    .cookie("patientToken", "", {
      httpOnly: true,
      expires: new Date(Date.now()),
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .json({
      success: true,
      message: "Patient Logged Out Successfully!",
    });
});

// -----------------------------------------
// Add New Doctor (with Cloudinary avatar upload)
// -----------------------------------------
export const addNewDoctor = catchAsyncErrors(async (req, res, next) => {
  if (!req.files || Object.keys(req.files).length === 0) {
    return next(new ErrorHandler("Doctor avatar is required!", 400));
  }

  const { doctrAvatar } = req.files;

  const allowedFormats = ["image/png", "image/jpeg", "image/webp"];
  if (!allowedFormats.includes(doctrAvatar.mimetype)) {
    return next(
      new ErrorHandler(
        "File format not supported! Please upload PNG, JPEG, or WEBP.",
        400
      )
    );
  }

  const {
    firstName, lastName, email, phone,
    password, gender, aadhar, dob, doctrDptmnt,
  } = req.body;

  if (
    !firstName || !lastName || !email || !phone ||
    !password || !gender || !aadhar || !dob || !doctrDptmnt
  ) {
    return next(new ErrorHandler("Please provide full details!", 400));
  }

  const isRegistered = await User.findOne({ email });
  if (isRegistered) {
    return next(
      new ErrorHandler(
        `${isRegistered.role} already registered with this email!`,
        400
      )
    );
  }

  // FIX: Use cloudinary.v2.uploader (not cloudinary.uploader)
  // FIX: Return error if Cloudinary upload fails instead of silently continuing
  const cloudinaryResponse = await cloudinary.v2.uploader.upload(
    doctrAvatar.tempFilePath
  );

  if (!cloudinaryResponse || cloudinaryResponse.error) {
    console.error(
      "Cloudinary Error:",
      cloudinaryResponse?.error || "Unknown Cloudinary Error"
    );
    return next(
      new ErrorHandler("Failed to upload doctor avatar. Please try again!", 500)
    );
  }

  const doctor = await User.create({
    firstName, lastName, email, phone,
    password, gender, aadhar, dob,
    role: "Doctor",
    doctrDptmnt,
    doctrAvatar: {
      public_id: cloudinaryResponse.public_id,
      url: cloudinaryResponse.secure_url,
    },
  });

  // FIX: 201 for resource creation
  res.status(201).json({
    success: true,
    message: "New Doctor Registered Successfully!",
    doctor,
  });
});
