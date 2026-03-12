import mongoose, { Schema, Document, Types } from "mongoose";

type Comment = {
  _id?: Types.ObjectId;
  text: string;
  author?: Types.ObjectId;
  createdAt?: Date;
};

export interface IStory extends Document {
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  imageData?: string;
  videoData?: string;
  hashtags: string[];
  author: Types.ObjectId;
  comments: Comment[];
}

const CommentSchema = new Schema<Comment>(
  {
    text: { type: String, required: true, trim: true },
    author: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

const StorySchema = new Schema<IStory>(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    imageUrl: { type: String, trim: true },
    videoUrl: { type: String, trim: true },
    imageData: { type: String },
    videoData: { type: String },
    hashtags: { type: [String], default: [] },

    author: { type: Schema.Types.ObjectId, ref: "User", required: true },

    comments: { type: [CommentSchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model<IStory>("Story", StorySchema);
