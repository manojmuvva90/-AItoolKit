import mongoose, { Document, Schema } from "mongoose";

// Define a TypeScript interface for strong typing
export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: "student" | "staff" | "faculty" | "admin" | "superadmin";
  status: "active" | "suspended";
  createdAt: Date;
  updatedAt: Date;
  profileImage: { type: String; default: "" };
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["student", "staff", "faculty", "admin", "superadmin"],
      default: "student",
    },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    profileImage: { type: String, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model<IUser>("User", userSchema);
