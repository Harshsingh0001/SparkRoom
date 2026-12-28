import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
  {
    isGroup: { type: Boolean, default: false },
    isChannel: { type: Boolean, default: false },
    channelCategory: {
      type: String,
      enum: ['general', 'serious_work', 'tasks', 'fun_games', 'music', 'announcements', 'learning'],
      default: 'general',
    },
    isSelfNotes: { type: Boolean, default: false },
    e2eeEnabled: { type: Boolean, default: false },
    disappearingSeconds: { type: Number, default: 0 }, // 0 = off, e.g. 10, 60, 86400
    name: { type: String, trim: true, maxlength: 80, default: '' },
    description: { type: String, trim: true, maxlength: 250, default: '' },
    inviteCode: { type: String, unique: true, sparse: true, default: undefined },
    webhookToken: { type: String, unique: true, sparse: true, default: undefined },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    huddleParticipants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
    pinnedMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
    // Soft-delete 10-day retention for deleted chats
    deletedForAllAt: { type: Date, default: null },
    purgeAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

chatSchema.index({ participants: 1 });

export default mongoose.model('Chat', chatSchema);
