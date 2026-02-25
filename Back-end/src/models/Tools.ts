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

  exampleInput?: string;
  exampleOutput?: string;
  strengths?: string;
  weaknesses?: string;
  otherComments?: string;

  submittedBy: Types.ObjectId;
  status: ToolStatus;
}

const ToolSchema = new Schema<ITool>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    toolURL: { type: String, required: true, trim: true },

    keyWords: { type: String, trim: true },
    aiToolUsed: { type: String, trim: true },
    category: { type: String, trim: true },
    primaryUser: { type: String, trim: true },

    exampleInput: { type: String, trim: true },
    exampleOutput: { type: String, trim: true },

    strengths: { type: String, trim: true },
    weaknesses: { type: String, trim: true },

    otherComments: { type: String, trim: true },

    submittedBy: {
      type: Schema.Types.ObjectId,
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
