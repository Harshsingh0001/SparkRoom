import mongoose from 'mongoose';

const storySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    text: { type: String, trim: true, maxlength: 280, default: '' },
    mediaUrl: { type: String, default: null },
    bgGradient: { type: String, default: 'from-cyan-500 to-blue-600' },
    viewers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export default mongoose.model('Story', storySchema);
