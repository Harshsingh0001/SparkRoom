import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-z0-9_]+$/,
    },
    friendCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
      unique: true,
      default: undefined,
    },
    phone: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
      default: undefined,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    bio: {
      type: String,
      maxlength: 200,
      default: 'Hey there! I am using SparkRoom Desktop.',
    },
    moodStatus: {
      type: String,
      maxlength: 60,
      default: '',
    },
    avatarColor: {
      type: String,
      default: '#6366F1',
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    privacy: {
      findByEmail: { type: Boolean, default: true },
      findByPhone: { type: Boolean, default: true },
      showLastSeen: { type: Boolean, default: true },
    },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    pinnedChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chat' }],
    favoriteChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chat' }],
    lockedChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chat' }],
    mutedChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chat' }],
    archivedChats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chat' }],
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorCode: { type: String, select: false, default: null },
    twoFactorExpiresAt: { type: Date, select: false, default: null },
    recoveryCode: { type: String, select: false, default: null },
    recoveryExpiresAt: { type: Date, select: false, default: null },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.pre('validate', function (next) {
  const hasEmail = Boolean(this.email && this.email.trim());
  const hasPhone = Boolean(this.phone && this.phone.trim());
  if (!hasEmail && !hasPhone) {
    this.invalidate(
      'email',
      'At least one Email address or Phone number is required for account recovery and friend discovery.'
    );
  }
  next();
});

export default mongoose.model('User', userSchema);
