import mongoose from 'mongoose';

const savedDestinationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    destination: {
      type: String,
      required: [true, 'Destination name is required'],
      trim: true,
      maxlength: 120,
    },
    country: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

savedDestinationSchema.index({ userId: 1, destination: 1 }, { unique: true });

export const SavedDestination = mongoose.model('SavedDestination', savedDestinationSchema);
