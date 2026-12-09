import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const travelPreferencesSchema = new mongoose.Schema(
  {
    travelStyle: {
      type: String,
      trim: true,
      default: 'Adventure & Nature',
    },
    interests: {
      type: [String],
      default: ['Nature & Scenic Views', 'Local Street Food'],
    },
    dietaryPreference: {
      type: String,
      enum: ['any', 'vegetarian', 'vegan', 'non-vegetarian', 'halal', 'gluten-free'],
      default: 'any',
    },
    accommodationPreference: {
      type: String,
      enum: ['budget', 'mid-range', 'boutique', 'luxury'],
      default: 'mid-range',
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'INR',
    },
    homeCity: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    travelPreferences: {
      type: travelPreferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    travelPreferences: this.travelPreferences,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);
