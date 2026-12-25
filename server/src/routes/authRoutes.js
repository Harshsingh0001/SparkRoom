import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
const AVATAR_COLORS = ['#6366F1', '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EC4899'];

function normalizePhone(phone) {
  if (!phone) return undefined;
  const cleaned = phone.replace(/[\s()-]/g, '').trim();
  return cleaned || undefined;
}

function generateFriendCode(username) {
  const prefix = username.replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase() || 'USER';
  const num = crypto.randomInt(1000, 9999);
  return `${prefix}#${num}`;
}

function signToken(userId, sessionId) {
  return jwt.sign({ sub: String(userId), sid: String(sessionId) }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
}

async function sendEmailCodeIfConfigured(toEmail, subject, code) {
  if (!process.env.SMTP_HOST || !toEmail) return false;
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'no-reply@pulselink.app',
      to: toEmail,
      subject,
      text: `Your SparkRoom verification code is: ${code} (valid for 15 minutes).`,
    });
    return true;
  } catch {
    return false;
  }
}

function sanitizeUser(user) {
  return {
    id: String(user._id),
    displayName: user.displayName,
    username: user.username,
    friendCode: user.friendCode,
    email: user.email || null,
    phone: user.phone || null,
    bio: user.bio,
    moodStatus: user.moodStatus || '',
    avatarColor: user.avatarColor,
    avatarUrl: user.avatarUrl || null,
    privacy: user.privacy,
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    pinnedChats: (user.pinnedChats || []).map(String),
    favoriteChats: (user.favoriteChats || []).map(String),
    lockedChats: (user.lockedChats || []).map(String),
    mutedChats: (user.mutedChats || []).map(String),
    archivedChats: (user.archivedChats || []).map(String),
    isOnline: user.isOnline,
    lastSeen: user.lastSeen,
  };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { displayName, username, email, phone, password } = req.body;
    const cleanName = (displayName || '').trim();
    const cleanUsername = (username || '').trim().toLowerCase().replace(/^@/, '');
    const cleanEmail = (email || '').trim().toLowerCase() || undefined;
    const cleanPhone = normalizePhone(phone);

    if (!cleanName || !cleanUsername || !password) {
      return res.status(400).json({ success: false, message: 'Display name, username, and password are required.' });
    }
    if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({ success: false, message: 'Username must be 3-30 characters (letters, numbers, underscores).' });
    }
    if (!cleanEmail && !cleanPhone) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one Email address or Phone number for recovery and friend search.',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const orConditions = [{ username: cleanUsername }];
    if (cleanEmail) orConditions.push({ email: cleanEmail });
    if (cleanPhone) orConditions.push({ phone: cleanPhone });

    if (await User.findOne({ $or: orConditions })) {
      return res.status(409).json({ success: false, message: 'Username, email, or phone is already registered.' });
    }

    let friendCode = generateFriendCode(cleanUsername);
    while (await User.exists({ friendCode })) {
      friendCode = generateFriendCode(cleanUsername);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = AVATAR_COLORS[crypto.randomInt(0, AVATAR_COLORS.length)];

    const user = await User.create({
      displayName: cleanName,
      username: cleanUsername,
      friendCode,
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash,
      avatarColor,
    });

    const session = await Session.create({
      userId: user._id,
      deviceName: req.headers['user-agent']?.slice(0, 60) || 'SparkRoom Desktop',
      ipAddress: req.ip || '',
    });

    const token = signToken(user._id, session._id);
    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { token, user: sanitizeUser(user) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    const raw = (identifier || '').trim();
    if (!raw || !password) {
      return res.status(400).json({ success: false, message: 'Enter username/email/phone and password.' });
    }

    const cleanLower = raw.toLowerCase().replace(/^@/, '');
    const cleanPhone = normalizePhone(raw);
    const orConditions = [{ username: cleanLower }, { email: cleanLower }];
    if (cleanPhone) orConditions.push({ phone: cleanPhone });

    const user = await User.findOne({ $or: orConditions }).select('+passwordHash +twoFactorCode +twoFactorExpiresAt');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    if (user.twoFactorEnabled) {
      const code = String(crypto.randomInt(100000, 999999));
      user.twoFactorCode = code;
      user.twoFactorExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();
      await sendEmailCodeIfConfigured(user.email, 'SparkRoom 2FA Code', code);
      return res.json({
        success: true,
        data: {
          requires2FA: true,
          userId: String(user._id),
          devCodeHint: code,
        },
      });
    }

    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    const session = await Session.create({
      userId: user._id,
      deviceName: req.headers['user-agent']?.slice(0, 60) || 'SparkRoom Desktop',
      ipAddress: req.ip || '',
    });

    const token = signToken(user._id, session._id);
    return res.json({
      success: true,
      message: 'Login successful.',
      data: { token, user: sanitizeUser(user) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login/verify-2fa
router.post('/login/verify-2fa', async (req, res) => {
  try {
    const { userId, code } = req.body;
    const user = await User.findById(userId).select('+twoFactorCode +twoFactorExpiresAt');
    if (
      !user ||
      !user.twoFactorCode ||
      user.twoFactorCode !== String(code || '').trim() ||
      !user.twoFactorExpiresAt ||
      user.twoFactorExpiresAt < new Date()
    ) {
      return res.status(400).json({ success: false, message: 'Invalid or expired 2FA code.' });
    }

    user.twoFactorCode = null;
    user.twoFactorExpiresAt = null;
    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    const session = await Session.create({
      userId: user._id,
      deviceName: req.headers['user-agent']?.slice(0, 60) || 'SparkRoom Desktop',
      ipAddress: req.ip || '',
    });

    const token = signToken(user._id, session._id);
    return res.json({ success: true, data: { token, user: sanitizeUser(user) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/recover/request
router.post('/recover/request', async (req, res) => {
  try {
    const { contact } = req.body;
    const raw = (contact || '').trim();
    if (!raw) return res.status(400).json({ success: false, message: 'Enter registered email or phone.' });

    const cleanEmail = raw.toLowerCase();
    const cleanPhone = normalizePhone(raw);
    const orConditions = [{ email: cleanEmail }];
    if (cleanPhone) orConditions.push({ phone: cleanPhone });

    const user = await User.findOne({ $or: orConditions }).select('+recoveryCode +recoveryExpiresAt');
    if (!user) return res.status(404).json({ success: false, message: 'No matching account found.' });

    const code = String(crypto.randomInt(100000, 999999));
    user.recoveryCode = code;
    user.recoveryExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const emailSent = await sendEmailCodeIfConfigured(user.email, 'SparkRoom Account Recovery', code);
    return res.json({
      success: true,
      message: emailSent ? 'Recovery code emailed.' : 'Recovery code generated (valid 15 mins).',
      data: { channel: user.email === cleanEmail ? 'email' : 'phone', devCodeHint: code },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/recover/reset
router.post('/recover/reset', async (req, res) => {
  try {
    const { contact, code, newPassword } = req.body;
    const raw = (contact || '').trim();
    if (!raw || !code || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Valid contact, code, and 6+ char password required.' });
    }

    const cleanEmail = raw.toLowerCase();
    const cleanPhone = normalizePhone(raw);
    const orConditions = [{ email: cleanEmail }];
    if (cleanPhone) orConditions.push({ phone: cleanPhone });

    const user = await User.findOne({ $or: orConditions }).select('+recoveryCode +recoveryExpiresAt +passwordHash');
    if (
      !user ||
      user.recoveryCode !== String(code).trim() ||
      !user.recoveryExpiresAt ||
      user.recoveryExpiresAt < new Date()
    ) {
      return res.status(400).json({ success: false, message: 'Invalid or expired recovery code.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.recoveryCode = null;
    user.recoveryExpiresAt = null;
    await user.save();

    return res.json({ success: true, message: 'Password reset successful.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  return res.json({ success: true, data: { user: sanitizeUser(req.user) } });
});

// POST /api/auth/2fa/toggle
router.post('/2fa/toggle', authenticate, async (req, res) => {
  try {
    req.user.twoFactorEnabled = !req.user.twoFactorEnabled;
    await req.user.save();
    return res.json({ success: true, data: { user: sanitizeUser(req.user) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/auth/sessions
router.get('/sessions', authenticate, async (req, res) => {
  try {
    const sessions = await Session.find({ userId: req.user._id, revokedAt: null }).sort({ lastActiveAt: -1 });
    return res.json({
      success: true,
      data: {
        currentSessionId: req.sessionId || null,
        sessions,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/auth/sessions/:id
router.delete('/sessions/:id', authenticate, async (req, res) => {
  try {
    await Session.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { revokedAt: new Date() } }
    );
    return res.json({ success: true, message: 'Session signed out.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
