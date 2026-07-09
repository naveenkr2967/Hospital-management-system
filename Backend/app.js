import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import fileUpload from "express-fileupload";
import { errorMiddleware } from "./middlewares/errorMiddleware.js";
import userRouter from "./router/userRouter.js";
import messageRouter from "./router/messageRouter.js";
import appointmentRouter from "./router/appointmentRouter.js";

// NOTE: dotenv config and dbConnection are handled in server.js
// Do NOT call config() or dbConnection() here

const app = express();

// CORS
console.log("CORS Allowed Origins:", [process.env.FRONTEND_PATIENT, process.env.FRONTEND_ADMIN]);
app.use(
  cors({
    origin: [process.env.FRONTEND_PATIENT, process.env.FRONTEND_ADMIN],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp/",
  })
);

// Routes
app.use("/api/v1/message", messageRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/appointment", appointmentRouter);

// Global Error Handler — must be last
app.use(errorMiddleware);

export default app;
