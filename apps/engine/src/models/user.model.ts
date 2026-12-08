import mongoose, { Schema, type Model } from "mongoose";
import { envConfig } from "../config/env.config.js";

export interface UserDocument {
  userId: string;
  name: string;
  email: string;
  passwordHash?: string;
  verified: boolean;
  otpHash?: string;
  otpExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<UserDocument>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: false },
    verified: { type: Boolean, default: false },
    otpHash: { type: String, required: false },
    otpExpiresAt: { type: Date, required: false },
  },
  { timestamps: true },
);

export const UserModel: Model<UserDocument> =
  (mongoose.models.User as Model<UserDocument> | undefined) ||
  mongoose.model<UserDocument>("User", UserSchema);

let connectPromise: Promise<typeof mongoose> | null = null;

export async function connectMongoIfConfigured(): Promise<boolean> {
  if (!envConfig.MONGODB_URI) return false;
  if (mongoose.connection.readyState === 1) return true;
  if (!connectPromise) {
    connectPromise = mongoose
      .connect(envConfig.MONGODB_URI, {
        dbName: "portal",
        serverSelectionTimeoutMS: 5000,
      })
      .catch((err) => {
        connectPromise = null;
        throw err;
      });
  }
  await connectPromise;
  return true;
}
