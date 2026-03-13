import mongoose, { Schema, Document, Types } from "mongoose";

export type ToolStatus = "pending" | "approved" | "rejected";

export interface ITool extends Document {
  title: string;
  description: string;
  toolURL: string;

  keyWords?: string;
  aiToolUsed?: string;
  category?: string;
  primaryUser?: string;
  image?: string;
  exampleInput?: string;
  exampleOutput?: string;
  strengths?: string;
  weaknesses?: string;
  otherComments?: string;

  submittedBy: Types.ObjectId;
  status: ToolStatus;
  rating?: number;
}

const ToolSchema = new Schema<ITool>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    toolURL: { type: String, required: true },
    keyWords: { type: String, default: "" },
    aiToolUsed: { type: String, default: "" },
    category: { type: String, default: "" },
    primaryUser: { type: String, default: "" },
    exampleInput: { type: String, default: "" },
    exampleOutput: { type: String, default: "" },
    strengths: { type: String, default: "" },
    weaknesses: { type: String, default: "" },
    otherComments: { type: String, default: "" },
    image: { type: String, default: "" },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);

export default mongoose.model<ITool>("Tool", ToolSchema);
