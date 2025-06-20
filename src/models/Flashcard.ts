import mongoose, { Document, Schema } from 'mongoose';

export interface IFlashcard extends Document {
  front: string;
  back: string;
  collectionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const flashcardSchema = new Schema<IFlashcard>({
  front: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 1000
  },
  back: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 1000
  },
  collectionId: {
    type: Schema.Types.ObjectId,
    ref: 'Collection',
    required: true
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

flashcardSchema.index({ collectionId: 1 });
flashcardSchema.index({ userId: 1 });

export default mongoose.model<IFlashcard>('Flashcard', flashcardSchema); 