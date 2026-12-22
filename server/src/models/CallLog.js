import mongoose from 'mongoose';

const callLogSchema = new mongoose.Schema(
  {
    caller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    callee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    isVideo: { type: Boolean, default: false },
    status: { type: String, enum: ['completed', 'missed', 'rejected'], default: 'completed' },
  },
  { timestamps: true }
);

export default mongoose.model('CallLog', callLogSchema);
