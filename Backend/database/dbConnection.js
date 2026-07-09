import mongoose from "mongoose";
import dns from "dns";
import { MongoMemoryServer } from "mongodb-memory-server";
import { User } from "../models/userSchema.js";

let mongoServer;

const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ role: "Admin" });
    if (!adminExists) {
      console.log("No Admin found in database. Seeding default Admin...");
      await User.create({
        firstName: "Admin",
        lastName: "User",
        email: "naveenkumar@gmail.com",
        phone: "1234567890",
        aadhar: "123456789012",
        dob: new Date("2000-01-01"),
        gender: "Male",
        password: "Raj@1234567890",
        role: "Admin"
      });
      console.log("Default Admin seeded successfully: naveenkumar@gmail.com / Raj@1234567890");
    } else {
      console.log(`Admin user already exists in database: ${adminExists.email}`);
    }
  } catch (error) {
    console.error("Error seeding default Admin:", error);
  }
};

const seedPatient = async () => {
  try {
    const patientExists = await User.findOne({ role: "Patient" });
    if (!patientExists) {
      console.log("No Patient found in database. Seeding default Patient...");
      await User.create({
        firstName: "Patient",
        lastName: "User",
        email: "patient@gmail.com",
        phone: "9876543210",
        aadhar: "987654321012",
        dob: new Date("2000-01-01"),
        gender: "Male",
        password: "Raj@1234567890",
        role: "Patient"
      });
      console.log("Default Patient seeded successfully: patient@gmail.com / Raj@1234567890");
    } else {
      console.log(`Patient user already exists in database: ${patientExists.email}`);
    }
  } catch (error) {
    console.error("Error seeding default Patient:", error);
  }
};

export const dbConnection = async () => {
  try {
    dns.setServers(["1.1.1.1", "8.8.8.8"]);
  } catch (e) {
    console.log("DNS configuration skipped or failed");
  }

  let mongoUri = process.env.MONGO_URI;
  const isDefaultOrInvalid = !mongoUri || mongoUri.includes("hospital-management.qbafodt.mongodb.net");

  if (isDefaultOrInvalid) {
    console.log("Using In-Memory MongoDB Fallback...");
    try {
      mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
      console.log(`In-Memory MongoDB Server started at: ${mongoUri}`);
    } catch (err) {
      console.error("Failed to start In-Memory MongoDB Server:", err);
      process.exit(1);
    }
  }

  try {
    await mongoose.connect(mongoUri);
    console.log("Connected to Database successfully");
    await seedAdmin();
    await seedPatient();
  } catch (err) {
    console.log(`Connection to database failed: ${err}`);
    if (!isDefaultOrInvalid) {
      console.log("Attempting to fallback to In-Memory MongoDB...");
      try {
        mongoServer = await MongoMemoryServer.create();
        mongoUri = mongoServer.getUri();
        console.log(`In-Memory MongoDB Server started at: ${mongoUri}`);
        await mongoose.connect(mongoUri);
        console.log("Connected to In-Memory Database successfully");
        await seedAdmin();
        await seedPatient();
      } catch (fallbackErr) {
        console.log(`Fallback to In-Memory MongoDB failed: ${fallbackErr}`);
        process.exit(1);
      }
    } else {
      process.exit(1);
    }
  }
};

