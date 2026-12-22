import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    chatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    startAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Event', eventSchema);
