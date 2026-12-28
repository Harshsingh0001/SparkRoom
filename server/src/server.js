import dotenv from 'dotenv';
dotenv.config();

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { Server } from 'socket.io';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import storyRoutes from './routes/storyRoutes.js';
import callRoutes from './routes/callRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import adminRecoveryRoutes from './routes/adminRecoveryRoutes.js';
import { authenticate } from './middleware/auth.js';
import User from './models/User.js';
import Chat from './models/Chat.js';
import Message from './models/Message.js';
import ScheduledMessage from './models/ScheduledMessage.js';
import Task from './models/Task.js';

const PORT = Number(process.env.PORT || 5050);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/telechat_desktop';

const hasCloudinary = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('Cloudinary media storage enabled.');
}

const uploadsDir = path.resolve(process.cwd(), 'uploads');
const archiveDir = path.resolve(process.cwd(), 'private_archive');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(archiveDir)) fs.mkdirSync(archiveDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

const app = express();
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(uploadsDir));

app.get('/health', (_req, res) => res.json({ success: true, service: 'pulselink-server' }));

app.post('/api/upload', authenticate, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
  const mime = req.file.mimetype || '';
  const kind = mime.startsWith('image/')
    ? 'image'
    : mime.startsWith('video/')
      ? 'video'
      : mime.startsWith('audio/')
        ? 'audio'
        : 'file';

  if (hasCloudinary) {
    try {
      const uploaded = await cloudinary.uploader.upload(req.file.path, {
        folder: 'pulselink_media',
        resource_type: 'auto',
      });
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(201).json({
        success: true,
        data: {
          attachment: {
            url: uploaded.secure_url,
            cloudinaryPublicId: uploaded.public_id,
            name: req.file.originalname,
            mimeType: mime,
            size: req.file.size,
            kind,
          },
        },
      });
    } catch (err) {
      console.warn('Cloudinary upload failed, falling back to local storage:', err.message);
    }
  }

  return res.status(201).json({
    success: true,
    data: {
      attachment: {
        url: `/uploads/${req.file.filename}`,
        cloudinaryPublicId: null,
        name: req.file.originalname,
        mimeType: mime,
        size: req.file.size,
        kind,
      },
    },
  });
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/recover', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin/recovery', adminRecoveryRoutes);

// Public GitHub / Deploy Webhook Receiver for Channels
app.post('/api/webhooks/:token', async (req, res) => {
  try {
    const chat = await Chat.findOne({ webhookToken: req.params.token, deletedForAllAt: null });
    if (!chat) return res.status(404).json({ success: false, message: 'Invalid webhook token.' });

    const body = req.body || {};
    const ghEvent = req.headers['x-github-event'];
    let summary = '';
    if (ghEvent === 'push' && body.repository) {
      const commits = (body.commits || []).slice(0, 3).map((c) => `• ${c.message?.split('\n')[0]}`).join('\n');
      summary = `🚀 **GitHub Push** to \`${body.repository.full_name}\` (${body.ref?.replace('refs/heads/', '') || 'main'}) by **${body.pusher?.name || 'dev'}**\n${commits}`;
    } else if (ghEvent === 'pull_request' && body.pull_request) {
      summary = `🔀 **PR ${body.action}** in \`${body.repository?.full_name || 'repo'}\`: **${body.pull_request.title}**\n${body.pull_request.html_url || ''}`;
    } else {
      const title = body.title || body.service?.name || 'Webhook Alert';
      const text = body.text || body.message || body.status || JSON.stringify(body).slice(0, 240);
      summary = `🔔 **${title}**\n${text}`;
    }

    const senderId = chat.admins?.[0] || chat.participants?.[0];
    let msg = await Message.create({
      chatId: chat._id,
      sender: senderId,
      text: summary.trim(),
      deliveredTo: [senderId],
      readBy: [senderId],
    });
    chat.lastMessage = msg._id;
    await chat.save();
    msg = await msg.populate('sender', 'displayName username avatarColor');
    io.to(chat.participants.map((u) => `user:${u}`)).emit('message:new', { chatId: String(chat._id), message: msg });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/admin-recovery', (_req, res) => {
  res.sendFile(path.resolve(process.cwd(), 'src', 'public', 'admin-recovery.html'));
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: true } });
app.set('io', io);
const channelMusicState = new Map();

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return next(new Error('User not found'));
    socket.userId = String(user._id);
    socket.username = user.username;
    socket.displayName = user.displayName;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', async (socket) => {
  const uid = socket.userId;
  socket.join(`user:${uid}`);
  await User.findByIdAndUpdate(uid, { isOnline: true, lastSeen: new Date() });
  io.emit('user:presence', { userId: uid, isOnline: true, lastSeen: new Date() });

  socket.on('typing:start', ({ chatId, recipientIds = [] }) => {
    recipientIds.forEach((rid) => {
      if (rid !== uid) io.to(`user:${rid}`).emit('typing:update', { chatId, userId: uid, username: socket.username, isTyping: true });
    });
  });

  socket.on('typing:stop', ({ chatId, recipientIds = [] }) => {
    recipientIds.forEach((rid) => {
      if (rid !== uid) io.to(`user:${rid}`).emit('typing:update', { chatId, userId: uid, username: socket.username, isTyping: false });
    });
  });

  // WebRTC Call Signaling
  socket.on('call:offer', ({ toUserId, offer, isVideo }) => {
    io.to(`user:${toUserId}`).emit('call:incoming', { fromUserId: uid, fromName: socket.displayName, offer, isVideo });
  });
  socket.on('call:answer', ({ toUserId, answer }) => io.to(`user:${toUserId}`).emit('call:answered', { fromUserId: uid, answer }));
  socket.on('call:ice', ({ toUserId, candidate }) => io.to(`user:${toUserId}`).emit('call:ice', { fromUserId: uid, candidate }));
  socket.on('call:reject', ({ toUserId }) => io.to(`user:${toUserId}`).emit('call:rejected', { fromUserId: uid }));
  socket.on('call:end', ({ toUserId }) => io.to(`user:${toUserId}`).emit('call:ended', { fromUserId: uid }));

  // Mesh Multi-User Group Video Call Signaling (3-6+ participants)
  socket.on('group-call:join', async ({ chatId, isVideo }) => {
    const room = `group-call:${chatId}`;
    socket.join(room);
    socket.to(room).emit('group-call:peer-joined', { peerId: uid, peerName: socket.displayName, isVideo });
    const chat = await Chat.findById(chatId).select('name participants');
    if (chat) {
      const others = chat.participants.map(String).filter((p) => p !== uid);
      io.to(others.map((p) => `user:${p}`)).emit('group-call:incoming', {
        chatId: String(chatId),
        chatName: chat.name || 'Group Call',
        fromUserId: uid,
        fromName: socket.displayName,
        isVideo,
      });
    }
  });
  socket.on('group-call:offer', ({ chatId, toUserId, offer }) => {
    io.to(`user:${toUserId}`).emit('group-call:offer', { chatId, fromUserId: uid, fromName: socket.displayName, offer });
  });
  socket.on('group-call:answer', ({ chatId, toUserId, answer }) => {
    io.to(`user:${toUserId}`).emit('group-call:answer', { chatId, fromUserId: uid, answer });
  });
  socket.on('group-call:ice', ({ chatId, toUserId, candidate }) => {
    io.to(`user:${toUserId}`).emit('group-call:ice', { chatId, fromUserId: uid, candidate });
  });
  socket.on('group-call:leave', ({ chatId }) => {
    const room = `group-call:${chatId}`;
    socket.leave(room);
    socket.to(room).emit('group-call:peer-left', { peerId: uid });
  });

  // Group Voice Huddle
  socket.on('huddle:join', async ({ chatId }) => {
    const chat = await Chat.findByIdAndUpdate(chatId, { $addToSet: { huddleParticipants: uid } }, { new: true });
    if (chat) io.to(chat.participants.map((p) => `user:${p}`)).emit('huddle:updated', { chatId, huddleParticipants: chat.huddleParticipants });
  });
  socket.on('huddle:leave', async ({ chatId }) => {
    const chat = await Chat.findByIdAndUpdate(chatId, { $pull: { huddleParticipants: uid } }, { new: true });
    if (chat) io.to(chat.participants.map((p) => `user:${p}`)).emit('huddle:updated', { chatId, huddleParticipants: chat.huddleParticipants });
  });

  // Synced Channel Music / Lo-Fi Listening Room
  socket.on('channel:music-join', ({ chatId }) => {
    if (!chatId) return;
    socket.join(`music:${chatId}`);
    const state = channelMusicState.get(String(chatId));
    if (state) socket.emit('channel:music-state', state);
  });

  socket.on('channel:music-sync', async ({ chatId, track, queue, isPlaying, positionSec = 0 }) => {
    if (!chatId) return;
    const nextState = {
      chatId: String(chatId),
      track: track || null,
      queue: Array.isArray(queue) ? queue : [],
      isPlaying: Boolean(isPlaying),
      positionSec: Number(positionSec) || 0,
      updatedBy: socket.displayName,
      updatedAt: Date.now(),
    };
    channelMusicState.set(String(chatId), nextState);
    io.to(`music:${chatId}`).emit('channel:music-state', nextState);
  });

  socket.on('channel:music-leave', ({ chatId }) => {
    if (chatId) socket.leave(`music:${chatId}`);
  });

  socket.on('disconnect', async () => {
    const lastSeen = new Date();
    await User.findByIdAndUpdate(uid, { isOnline: false, lastSeen });
    await Chat.updateMany({ huddleParticipants: uid }, { $pull: { huddleParticipants: uid } });
    io.emit('user:presence', { userId: uid, isOnline: false, lastSeen });
  });
});

// 10-Day Retention Auto-Purge Job:
// Permanently deletes ONLY deleted/disappearing messages & chats whose 10-day purgeAt has passed,
// and removes any uploaded media files from disk.
async function runRetentionPurge() {
  try {
    const now = new Date();

    // Move any newly expired disappearing message attachments to private_archive so users cannot access them
    const newlyExpired = await Message.find({
      expiresAt: { $lte: now },
      isDeleted: false,
    });
    for (const msg of newlyExpired) {
      for (const att of msg.attachments || []) {
        if (att.url?.startsWith('/uploads/')) {
          const fn = path.basename(att.url);
          const src = path.join(uploadsDir, fn);
          const dest = path.join(archiveDir, fn);
          if (fs.existsSync(src)) fs.renameSync(src, dest);
        }
      }
      msg.isDeleted = true;
      msg.deletedReason = 'disappeared';
      msg.deletedAt = now;
      await msg.save();
    }

    // Permanently purge records & archived media older than 10 days
    const expiredMsgs = await Message.find({ purgeAt: { $lte: now } });
    for (const msg of expiredMsgs) {
      for (const att of msg.attachments || []) {
        if (att.cloudinaryPublicId && hasCloudinary) {
          const resType = att.kind === 'video' || att.kind === 'audio' ? 'video' : att.kind === 'image' ? 'image' : 'raw';
          await cloudinary.uploader.destroy(att.cloudinaryPublicId, { resource_type: resType }).catch(() => {});
        }
        if (att.url?.startsWith('/uploads/')) {
          const fn = path.basename(att.url);
          const pubPath = path.join(uploadsDir, fn);
          const arcPath = path.join(archiveDir, fn);
          if (fs.existsSync(pubPath)) fs.unlinkSync(pubPath);
          if (fs.existsSync(arcPath)) fs.unlinkSync(arcPath);
        }
      }
    }
    if (expiredMsgs.length > 0) {
      await Message.deleteMany({ purgeAt: { $lte: now } });
      console.log(`[Retention Purge] Permanently deleted ${expiredMsgs.length} expired/deleted messages after 10-day window.`);
    }
    await Chat.deleteMany({ purgeAt: { $lte: now } });
  } catch (err) {
    console.error('Retention purge error:', err.message);
  }
}

// Scheduled Message Dispatcher (runs every 15s)
async function dispatchScheduledMessages() {
  try {
    const due = await ScheduledMessage.find({ sent: false, sendAt: { $lte: new Date() } });
    for (const item of due) {
      const chat = await Chat.findById(item.chatId);
      if (!chat || chat.deletedForAllAt) {
        item.sent = true;
        await item.save();
        continue;
      }
      let msg = await Message.create({
        chatId: chat._id,
        sender: item.sender,
        text: item.text,
        deliveredTo: [item.sender],
        readBy: [item.sender],
      });
      chat.lastMessage = msg._id;
      await chat.save();
      msg = await msg.populate('sender', 'displayName username avatarColor');
      io.to(chat.participants.map((u) => `user:${u}`)).emit('message:new', { chatId: String(chat._id), message: msg });
      item.sent = true;
      await item.save();
    }
  } catch (err) {
    console.error('Scheduled dispatch error:', err.message);
  }
}

// Task Deadline Auto-Reminder Checker (runs every 60s)
async function checkTaskDeadlines() {
  try {
    const now = new Date();
    const in1h = new Date(now.getTime() + 60 * 60 * 1000);
    const dueTasks = await Task.find({
      status: { $ne: 'done' },
      dueDate: { $ne: null, $lte: in1h },
      $or: [{ reminded1h: false }, { remindedOverdue: false }],
    });

    for (const task of dueTasks) {
      const isOverdue = task.dueDate <= now;
      if (isOverdue && task.remindedOverdue) continue;
      if (!isOverdue && task.reminded1h) continue;

      if (isOverdue) task.remindedOverdue = true;
      else task.reminded1h = true;
      await task.save();

      const targets = [...new Set([String(task.assignedTo), ...(task.assignees || []).map(String)])];
      const label = isOverdue ? `Overdue Task: ${task.title}` : `Task due in <1h: ${task.title}`;
      io.to(targets.map((id) => `user:${id}`)).emit('task:reminder', {
        taskId: String(task._id),
        title: task.title,
        isOverdue,
        chatId: task.chatId ? String(task.chatId) : null,
        message: label,
      });

      if (task.chatId) {
        const chat = await Chat.findById(task.chatId);
        if (chat && !chat.deletedForAllAt) {
          let msg = await Message.create({
            chatId: chat._id,
            sender: task.createdBy,
            text: `⏰ **${label}**`,
            deliveredTo: [task.createdBy],
            readBy: [task.createdBy],
          });
          msg = await msg.populate('sender', 'displayName username avatarColor');
          io.to(chat.participants.map((u) => `user:${u}`)).emit('message:new', { chatId: String(chat._id), message: msg });
        }
      }
    }
  } catch (err) {
    console.error('Task reminder error:', err.message);
  }
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB:', MONGODB_URI);
    runRetentionPurge();
    setInterval(runRetentionPurge, 15 * 60 * 1000);
    setInterval(dispatchScheduledMessages, 15 * 1000);
    setInterval(checkTaskDeadlines, 60 * 1000);
    server.listen(PORT, () => console.log(`SparkRoom Server listening on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
