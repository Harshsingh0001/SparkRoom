import mongoose from 'mongoose';

const reactionSchema = new mongoose.Schema(
  {
    emoji: { type: String, required: true },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { _id: false }
);

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    cloudinaryPublicId: { type: String, default: null },
    name: { type: String, required: true },
    mimeType: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0 },
    kind: { type: String, enum: ['image', 'video', 'audio', 'file'], default: 'file' },
  },
  { _id: false }
);

const pollOptionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    chatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chat',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    isEncrypted: { type: Boolean, default: false },
    iv: { type: String, default: null },
    attachments: [attachmentSchema],
    reactions: [reactionSchema],
    savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    parentMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
      index: true,
    },
    threadCount: { type: Number, default: 0 },
    forwardedFrom: {
      senderName: { type: String, default: null },
    },
    poll: {
      question: { type: String, default: null },
      isQuiz: { type: Boolean, default: false },
      correctOptionIndex: { type: Number, default: null },
      options: [pollOptionSchema],
    },
    game: {
      kind: { type: String, default: null }, // 'tictactoe'
      board: { type: [String], default: undefined }, // 9 cells: '', 'X', 'O'
      turn: { type: String, default: 'X' },
      winner: { type: String, default: null }, // 'X', 'O', 'draw', null
      playerX: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      playerO: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    partyGame: { type: mongoose.Schema.Types.Mixed, default: null },
    standup: { type: mongoose.Schema.Types.Mixed, default: null },
    stickerUrl: { type: String, default: null },
    linkPreview: {
      url: String,
      title: String,
      description: String,
    },
    editedAt: { type: Date, default: null },
    // Soft-delete & Disappearing 10-day retention fields:
    // Hidden immediately in UI when isDeleted=true or expiresAt <= now,
    // then permanently purged from DB + disk after 10 days (purgeAt).
    isDeleted: { type: Boolean, default: false },
    deletedReason: { type: String, enum: ['manual', 'disappeared', null], default: null },
    deletedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    purgeAt: { type: Date, default: null, index: true },
    deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

messageSchema.index({ chatId: 1, parentMessageId: 1, createdAt: 1 });
messageSchema.index({ chatId: 1, isDeleted: 1, readBy: 1 });

export default mongoose.model('Message', messageSchema);
