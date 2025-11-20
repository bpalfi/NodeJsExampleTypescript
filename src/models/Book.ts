import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IBook extends Document {
  title: string;
  author: string;
  publishedYear?: number;
  tags?: string[];
  metadata?: Record<string, string>;
  createdAt: Date;
  createdBy: Types.ObjectId;
}

const BookSchema = new Schema<IBook>({
  title: { type: String, required: true, index: true },
  author: { type: String, required: true, index: true },
  publishedYear: { type: Number },
  tags: { type: [String], default: [] },
  metadata: { type: Map, of: String, default: {} },
  createdAt: { type: Date, default: Date.now },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }
});

BookSchema.index({ title: 'text', author: 'text' });

export const Book: Model<IBook> = mongoose.model<IBook>('Book', BookSchema);
