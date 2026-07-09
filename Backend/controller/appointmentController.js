import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { Appointment } from "../models/appointmentSchema.js";
import { User } from "../models/userSchema.js";

// -----------------------------------------
// Book a New Appointment
// -----------------------------------------
export const postAppointment = catchAsyncErrors(async (req, res, next) => {
  const {
    firstName, lastName, email, phone, aadhar, dob,
    gender, appointment_date, department,
    doctor_firstName, doctor_lastName,
    hasVisited, address,
  } = req.body;

  if (
    !firstName || !lastName || !email || !phone || !aadhar ||
    !dob || !gender || !appointment_date || !department ||
    !doctor_firstName || !doctor_lastName || !address
  ) {
    return next(new ErrorHandler("Please fill the full form!", 400));
  }

  // Find matching doctor by name, role and department
  const isConflict = await User.find({
    firstName: doctor_firstName,
    lastName: doctor_lastName,
    role: "Doctor",
    doctrDptmnt: department,
  });

  if (isConflict.length === 0) {
    return next(new ErrorHandler("Doctor not found!", 404));
  }

  if (isConflict.length > 1) {
    return next(
      new ErrorHandler(
        "Multiple doctors found with the same name! Please contact us via email or phone.",
        400 // FIX: was 404, but this is a conflict/bad-request scenario
      )
    );
  }

  const doctorId = isConflict[0]._id;
  const patientId = req.user._id;

  const appointment = await Appointment.create({
    firstName, lastName, email, phone, aadhar, dob,
    gender, appointment_date, department,
    doctor: {
      firstName: doctor_firstName,
      lastName: doctor_lastName,
    },
    hasVisited,
    address,
    doctorId,
    patientId,
  });

  // FIX: 201 for resource creation
  res.status(201).json({
    success: true,
    message: "Appointment booked successfully!",
    appointment,
  });
});

// -----------------------------------------
// Get All Appointments (Admin only)
// -----------------------------------------
export const getAllAppointments = catchAsyncErrors(async (req, res, next) => {
  const appointments = await Appointment.find();
  res.status(200).json({
    success: true,
    appointments,
  });
});

// -----------------------------------------
// Update Appointment Status (Admin only)
// -----------------------------------------
export const updateAppointmentStatus = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;

  let appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  appointment = await Appointment.findByIdAndUpdate(id, req.body, {
    new: true,
    runValidators: true,
  }); // FIX: removed deprecated useFindAndModify option (not needed in Mongoose 6+)

  res.status(200).json({
    success: true,
    message: "Appointment status updated successfully!",
    appointment,
  });
});

// -----------------------------------------
// Delete Appointment (Admin only)
// -----------------------------------------
export const deleteAppointment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found!", 404));
  }

  await appointment.deleteOne();

  res.status(200).json({
    success: true,
    message: "Appointment deleted successfully!",
  });
});
