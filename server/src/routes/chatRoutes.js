import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import crypto from 'node:crypto';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import ScheduledMessage from '../models/ScheduledMessage.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000;
const uploadsDir = path.resolve(process.cwd(), 'uploads');
const archiveDir = path.resolve(process.cwd(), 'private_archive');

function moveAttachmentsToPrivateArchive(attachments = []) {
  if (!fs.existsSync(archiveDir)) fs.mkdirSync(archiveDir, { recursive: true });
  for (const att of attachments) {
    if (att.url?.startsWith('/uploads/')) {
      const filename = path.basename(att.url);
      const srcPath = path.join(uploadsDir, filename);
      const destPath = path.join(archiveDir, filename);
      if (fs.existsSync(srcPath)) {
        fs.renameSync(srcPath, destPath);
      }
    }
  }
}

function makeInviteCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function sanitizeMessageForClient(msgObj) {
  const m = msgObj.toObject ? msgObj.toObject() : { ...msgObj };
  const isExpired = Boolean(m.expiresAt && new Date(m.expiresAt) <= new Date());
  if (m.isDeleted || isExpired) {
    return {
      ...m,
      isDeleted: true,
      isExpired,
      text: '',
      attachments: [],
      stickerUrl: null,
      linkPreview: null,
      poll: null,
    };
  }
  return m;
}

async function fetchLinkPreviewIfUrl(text) {
  const match = text?.match(/https?:\/\/[^\s]+/);
  if (!match) return null;
  const targetUrl = match[0];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const resp = await fetch(targetUrl, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!resp.ok || !resp.headers.get('content-type')?.includes('text/html')) return null;
    const html = (await resp.text()).slice(0, 30000);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    if (!titleMatch) return null;
    return {
      url: targetUrl,
      title: titleMatch[1].trim().slice(0, 120),
      description: descMatch ? descMatch[1].trim().slice(0, 200) : '',
    };
  } catch {
    return null;
  }
}

// GET /api/chats
router.get('/', async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.user._id, deletedForAllAt: null })
      .populate('participants', 'displayName username friendCode avatarColor avatarUrl isOnline lastSeen bio privacy')
      .populate({ path: 'lastMessage', populate: { path: 'sender', select: 'displayName username' } })
      .populate({ path: 'pinnedMessage', populate: { path: 'sender', select: 'displayName username' } })
      .sort({ updatedAt: -1 })
      .lean();

    const chatIds = chats.map((c) => c._id);
    const now = new Date();
    const unreadAgg = chatIds.length > 0
      ? await Message.aggregate([
          {
            $match: {
              chatId: { $in: chatIds },
              parentMessageId: null,
              sender: { $ne: req.user._id },
              readBy: { $ne: req.user._id },
              isDeleted: false,
              $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
            },
          },
          { $group: { _id: '$chatId', count: { $sum: 1 } } },
        ])
      : [];
    const unreadMap = new Map(unreadAgg.map((u) => [String(u._id), u.count]));

    const chatsWithUnread = chats.map((c) => ({
      ...c,
      lastMessage: c.lastMessage ? sanitizeMessageForClient(c.lastMessage) : null,
      unreadCount: unreadMap.get(String(c._id)) || 0,
    }));

    return res.json({ success: true, data: { chats: chatsWithUnread } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/chats/search?q=... (global message search across all user chats)
router.get('/search', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 2) return res.json({ success: true, data: { results: [] } });

    const userChats = await Chat.find({ participants: req.user._id, deletedForAllAt: null }).select('_id name isGroup');
    const chatIds = userChats.map((c) => c._id);
    const chatMap = new Map(userChats.map((c) => [String(c._id), c]));

    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matches = await Message.find({
      chatId: { $in: chatIds },
      isDeleted: false,
      isEncrypted: false,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
      text: regex,
    })
      .populate('sender', 'displayName username')
      .sort({ createdAt: -1 })
      .limit(20);

    const results = matches.map((m) => ({
      messageId: String(m._id),
      chatId: String(m.chatId),
      chatName: chatMap.get(String(m.chatId))?.name || 'Direct Chat',
      senderName: m.sender?.displayName || 'User',
      text: m.text,
      createdAt: m.createdAt,
    }));

    return res.json({ success: true, data: { results } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/chats/:chatId (soft-delete chat & media, retained 10 days in DB before purge)
router.delete('/:chatId', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const now = new Date();
    const purgeAt = new Date(Date.now() + TEN_DAYS_MS);
    chat.deletedForAllAt = now;
    chat.purgeAt = purgeAt;
    await chat.save();

    const chatMsgs = await Message.find({ chatId: chat._id });
    for (const m of chatMsgs) {
      moveAttachmentsToPrivateArchive(m.attachments);
    }

    await Message.updateMany(
      { chatId: chat._id, purgeAt: null },
      { $set: { isDeleted: true, deletedAt: now, purgeAt } }
    );

    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('chat:deleted', {
      chatId: String(chat._id),
    });

    return res.json({
      success: true,
      message: 'Chat deleted for users. Data retained in archive for 10 days before permanent purge.',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/notes (open or create "My Notes" self-chat)
router.post('/notes', async (req, res) => {
  try {
    let chat = await Chat.findOne({
      isSelfNotes: true,
      deletedForAllAt: null,
      participants: [req.user._id],
    }).populate('participants', 'displayName username friendCode avatarColor avatarUrl isOnline lastSeen bio privacy');

    if (!chat) {
      chat = await Chat.create({
        isGroup: false,
        isSelfNotes: true,
        name: 'My Notes',
        participants: [req.user._id],
      });
      chat = await chat.populate('participants', 'displayName username friendCode avatarColor avatarUrl isOnline lastSeen bio privacy');
    }
    return res.json({ success: true, data: { chat } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/direct
router.post('/direct', async (req, res) => {
  try {
    const { participantId } = req.body;
    if (!participantId || participantId === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Valid participantId is required.' });
    }
    let chat = await Chat.findOne({
      isGroup: false,
      deletedForAllAt: null,
      participants: { $all: [req.user._id, participantId], $size: 2 },
    }).populate('participants', 'displayName username friendCode avatarColor isOnline lastSeen bio privacy');

    if (!chat) {
      chat = await Chat.create({ isGroup: false, participants: [req.user._id, participantId] });
      chat = await chat.populate('participants', 'displayName username friendCode avatarColor isOnline lastSeen bio privacy');
    }
    return res.json({ success: true, data: { chat } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/group
router.post('/group', async (req, res) => {
  try {
    const { name, description = '', participantIds = [], isChannel = false, channelCategory = 'general' } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ success: false, message: 'Name is required.' });
    const uniqueParticipants = Array.from(new Set([String(req.user._id), ...participantIds]));
    if (!isChannel && uniqueParticipants.length < 2) {
      return res.status(400).json({ success: false, message: 'Select at least 1 other member for a group.' });
    }

    const chat = await Chat.create({
      isGroup: true,
      isChannel: Boolean(isChannel),
      channelCategory: isChannel ? channelCategory : 'general',
      name: name.trim(),
      description: description.trim(),
      inviteCode: makeInviteCode(),
      participants: uniqueParticipants,
      admins: [req.user._id],
    });
    const populated = await chat.populate('participants', 'displayName username friendCode avatarColor isOnline lastSeen bio privacy');
    const io = req.app.get('io');
    if (io) uniqueParticipants.forEach((uid) => io.to(`user:${uid}`).emit('chat:created', { chat: populated }));
    return res.status(201).json({ success: true, data: { chat: populated } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/chats/:chatId/category (Channel category update)
router.patch('/:chatId/category', async (req, res) => {
  try {
    const { channelCategory } = req.body;
    const chat = await Chat.findOne({ _id: req.params.chatId, isChannel: true, admins: req.user._id });
    if (!chat) return res.status(403).json({ success: false, message: 'Only channel admins can change category.' });
    chat.channelCategory = channelCategory || 'general';
    await chat.save();
    return res.json({ success: true, data: { channelCategory: chat.channelCategory } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/join/:inviteCode
router.post('/join/:inviteCode', async (req, res) => {
  try {
    const code = req.params.inviteCode.trim().toUpperCase();
    const chat = await Chat.findOneAndUpdate(
      { inviteCode: code, isGroup: true, deletedForAllAt: null },
      { $addToSet: { participants: req.user._id } },
      { new: true }
    ).populate('participants', 'displayName username friendCode avatarColor isOnline lastSeen bio privacy');

    if (!chat) return res.status(404).json({ success: false, message: 'Invalid invite code.' });
    return res.json({ success: true, data: { chat } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Group Admin & Settings
router.post('/:chatId/members/remove', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, isGroup: true, admins: req.user._id });
    if (!chat) return res.status(403).json({ success: false, message: 'Admin permission required.' });
    const updated = await Chat.findByIdAndUpdate(
      chat._id,
      { $pull: { participants: req.body.userId, admins: req.body.userId } },
      { new: true }
    ).populate('participants', 'displayName username friendCode avatarColor isOnline lastSeen bio privacy');
    return res.json({ success: true, data: { chat: updated } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:chatId/admins/toggle', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, isGroup: true, admins: req.user._id });
    if (!chat) return res.status(403).json({ success: false, message: 'Admin permission required.' });
    const targetId = req.body.userId;
    const isAdm = chat.admins.some((id) => String(id) === targetId);
    const updated = await Chat.findByIdAndUpdate(
      chat._id,
      isAdm ? { $pull: { admins: targetId } } : { $addToSet: { admins: targetId } },
      { new: true }
    ).populate('participants', 'displayName username friendCode avatarColor isOnline lastSeen bio privacy');
    return res.json({ success: true, data: { chat: updated } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:chatId/leave', async (req, res) => {
  try {
    await Chat.findByIdAndUpdate(req.params.chatId, { $pull: { participants: req.user._id, admins: req.user._id } });
    return res.json({ success: true, message: 'Left group.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:chatId/e2ee', async (req, res) => {
  if (process.env.ALLOW_USER_E2EE !== 'true') {
    return res.status(403).json({
      success: false,
      message: 'Secret Mode is currently disabled by the administrator.',
    });
  }
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    chat.e2eeEnabled = !chat.e2eeEnabled;
    await chat.save();
    return res.json({ success: true, data: { e2eeEnabled: chat.e2eeEnabled } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/:chatId/disappearing (set disappearing timer in seconds)
router.post('/:chatId/disappearing', async (req, res) => {
  try {
    const seconds = Number(req.body.seconds || 0);
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    chat.disappearingSeconds = seconds;
    await chat.save();
    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('chat:disappearing', {
      chatId: String(chat._id),
      disappearingSeconds: seconds,
    });
    return res.json({ success: true, data: { disappearingSeconds: seconds } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/:chatId/disappearing/flush-seen (instant mode: purge seen messages on chat exit, retaining 10d DB backup)
router.post('/:chatId/disappearing/flush-seen', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    if (chat.disappearingSeconds !== -1) return res.json({ success: true, data: { flushed: 0 } });

    const seenMsgs = await Message.find({
      chatId: chat._id,
      isDeleted: false,
      sender: { $ne: req.user._id },
      readBy: req.user._id,
      $or: [{ savedBy: { $exists: false } }, { savedBy: { $size: 0 } }],
    }).select('_id');

    if (seenMsgs.length === 0) return res.json({ success: true, data: { flushed: 0 } });

    const now = new Date();
    const purgeAt = new Date(now.getTime() + TEN_DAYS_MS);
    const ids = seenMsgs.map((m) => m._id);

    await Message.updateMany(
      { _id: { $in: ids } },
      { $set: { isDeleted: true, deletedReason: 'disappeared', deletedAt: now, purgeAt } }
    );

    const io = req.app.get('io');
    const targets = chat.participants.map((u) => `user:${u}`);
    ids.forEach((id) => {
      io?.to(targets).emit('message:deleted', { chatId: String(chat._id), messageId: String(id), deletedReason: 'disappeared' });
    });

    return res.json({ success: true, data: { flushed: ids.length } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/chats/:chatId/messages (main timeline, excludes thread replies)
router.get('/:chatId/messages', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id, deletedForAllAt: null }).lean();
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const messages = await Message.find({ chatId: chat._id, parentMessageId: null, isDeleted: { $ne: true } })
      .populate('sender', 'displayName username avatarColor')
      .populate({ path: 'replyTo', select: 'text sender attachments isDeleted expiresAt', populate: { path: 'sender', select: 'displayName username' } })
      .sort({ createdAt: 1 })
      .limit(300)
      .lean();

    // Mark read asynchronously so response returns immediately
    Message.updateMany(
      { chatId: chat._id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id, deliveredTo: req.user._id } }
    ).then(() => {
      req.app.get('io')?.to(chat.participants.filter((u) => String(u) !== String(req.user._id)).map((u) => `user:${u}`)).emit('messages:read', {
        chatId: String(chat._id),
        readerId: String(req.user._id),
      });
    }).catch(() => {});

    return res.json({ success: true, data: { messages: messages.map(sanitizeMessageForClient) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/:chatId/messages
router.post('/:chatId/messages', async (req, res) => {
  try {
    const {
      text = '',
      attachments = [],
      replyTo = null,
      parentMessageId = null,
      stickerUrl = null,
      poll = null,
      game = null,
      partyGame = null,
      isEncrypted = false,
      iv = null,
    } = req.body;

    if (!text.trim() && (!Array.isArray(attachments) || attachments.length === 0) && !stickerUrl && !poll && !game && !partyGame) {
      return res.status(400).json({ success: false, message: 'Message content required.' });
    }

    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id, deletedForAllAt: null });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    if (chat.isChannel && !chat.admins.some((id) => String(id) === String(req.user._id))) {
      return res.status(403).json({ success: false, message: 'Only channel admins can post.' });
    }

    let expiresAt = null;
    let purgeAt = null;
    if (chat.disappearingSeconds > 0) {
      expiresAt = new Date(Date.now() + chat.disappearingSeconds * 1000);
      purgeAt = new Date(expiresAt.getTime() + TEN_DAYS_MS);
    }

    let message = await Message.create({
      chatId: chat._id,
      sender: req.user._id,
      text: text.trim(),
      isEncrypted: Boolean(isEncrypted),
      iv,
      attachments: Array.isArray(attachments) ? attachments : [],
      replyTo: replyTo || null,
      parentMessageId: parentMessageId || null,
      stickerUrl,
      poll: poll || undefined,
      game: game || undefined,
      partyGame: partyGame || null,
      linkPreview: null,
      expiresAt,
      purgeAt,
      deliveredTo: [req.user._id],
      readBy: [req.user._id],
    });

    // Fetch link preview asynchronously so sending never blocks on external websites
    if (!isEncrypted && text && /https?:\/\/[^\s]+/.test(text)) {
      fetchLinkPreviewIfUrl(text).then(async (preview) => {
        if (!preview) return;
        const updated = await Message.findByIdAndUpdate(message._id, { linkPreview: preview }, { new: true })
          .populate('sender', 'displayName username avatarColor');
        if (updated) {
          req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('message:updated', {
            chatId: String(chat._id),
            message: updated,
          });
        }
      }).catch(() => {});
    }

    if (parentMessageId) {
      await Message.findByIdAndUpdate(parentMessageId, { $inc: { threadCount: 1 } });
    } else {
      chat.lastMessage = message._id;
      await chat.save();
    }

    message = await message.populate('sender', 'displayName username avatarColor');
    if (message.replyTo) {
      message = await message.populate({
        path: 'replyTo',
        select: 'text sender attachments isDeleted expiresAt',
        populate: { path: 'sender', select: 'displayName username' },
      });
    }

    const eventName = parentMessageId ? 'thread:new' : 'message:new';
    const io = req.app.get('io');
    io?.to(chat.participants.map((u) => `user:${u}`)).emit(eventName, {
      chatId: String(chat._id),
      parentMessageId,
      message,
    });

    // Priority @Mentions Ping (@username, @all, @everyone)
    if (!isEncrypted && text.includes('@') && io) {
      const mentionTokens = [...text.matchAll(/@([a-zA-Z0-9_]+)/g)].map((m) => m[1].toLowerCase());
      if (mentionTokens.length > 0) {
        const mentionAll = mentionTokens.includes('all') || mentionTokens.includes('everyone');
        const targets = mentionAll
          ? chat.participants.filter((p) => String(p) !== String(req.user._id))
          : await User.find({
              _id: { $in: chat.participants, $ne: req.user._id },
              username: { $in: mentionTokens },
            }).select('_id');
        const targetIds = targets.map((t) => `user:${t._id || t}`);
        if (targetIds.length > 0) {
          io.to(targetIds).emit('mention:ping', {
            chatId: String(chat._id),
            chatName: chat.name || req.user.displayName,
            fromName: req.user.displayName,
            fromUsername: req.user.username,
            text: text.trim().slice(0, 90),
          });
        }
      }
    }

    return res.status(201).json({ success: true, data: { message } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/chats/:chatId/threads/:parentMessageId
router.get('/:chatId/threads/:parentMessageId', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const replies = await Message.find({ chatId: chat._id, parentMessageId: req.params.parentMessageId })
      .populate('sender', 'displayName username avatarColor')
      .sort({ createdAt: 1 });

    return res.json({ success: true, data: { replies: replies.map(sanitizeMessageForClient) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/:chatId/messages/:messageId/move (Tic-Tac-Toe move)
router.post('/:chatId/messages/:messageId/move', async (req, res) => {
  try {
    const { cellIndex } = req.body;
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id });
    if (!message || !message.game?.board || message.game.winner) {
      return res.status(400).json({ success: false, message: 'Game is not active.' });
    }

    const uid = String(req.user._id);
    if (!message.game.playerO && uid !== String(message.game.playerX)) {
      message.game.playerO = req.user._id;
    }

    const expectedPlayer = message.game.turn === 'X' ? String(message.game.playerX) : String(message.game.playerO);
    if (expectedPlayer && expectedPlayer !== uid) {
      return res.status(403).json({ success: false, message: 'Not your turn.' });
    }
    if (message.game.board[cellIndex]) {
      return res.status(400).json({ success: false, message: 'Cell already taken.' });
    }

    const board = [...message.game.board];
    board[cellIndex] = message.game.turn;

    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    let winner = null;
    for (const [a, b, c] of lines) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        winner = board[a];
        break;
      }
    }
    if (!winner && board.every(Boolean)) winner = 'draw';

    message.game.board = board;
    message.game.winner = winner;
    message.game.turn = message.game.turn === 'X' ? 'O' : 'X';
    await message.save();

    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('game:updated', {
      chatId: String(chat._id),
      messageId: String(message._id),
      game: message.game,
    });

    return res.json({ success: true, data: { game: message.game } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/:chatId/messages/:messageId/party-action (Truth & Dare, Antakshree, Word Chain)
router.post('/:chatId/messages/:messageId/party-action', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id });
    if (!message || !message.partyGame) return res.status(400).json({ success: false, message: 'Party game not found.' });

    const pg = { ...message.partyGame };
    const players = Array.isArray(pg.players) ? [...pg.players] : [];
    const { action, prompt = '', choice = '', word = '', letter = '', drawingDataUrl = '' } = req.body;

    if (action === 'join') {
      if (!players.some((p) => p.id === String(req.user._id))) {
        players.push({ id: String(req.user._id), name: req.user.displayName });
        pg.players = players;
      }
    } else if (action === 'draw') {
      pg.drawingDataUrl = drawingDataUrl;
    } else if (action === 'guess_log') {
      const guesses = Array.isArray(pg.guesses) ? [...pg.guesses] : [];
      if (word?.trim()) {
        guesses.push({ name: req.user.displayName, text: word.trim().slice(0, 40) });
        pg.guesses = guesses.slice(-5);
      }
    } else if (action === 'draw_number') {
      const called = Array.isArray(pg.calledNumbers) ? [...pg.calledNumbers] : [];
      const pool = Array.from({ length: 75 }, (_, i) => i + 1).filter((n) => !called.includes(n));
      if (pool.length > 0) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        pg.calledNumbers = [...called, picked];
        pg.lastNumber = picked;
        pg.round = (pg.round || 1) + 1;
      }
    } else if (action === 'spin') {
      const idx = typeof req.body.targetIdx === 'number' && players[req.body.targetIdx]
        ? req.body.targetIdx
        : players.length > 0 ? Math.floor(Math.random() * players.length) : 0;
      pg.currentTurnIdx = idx;
      pg.choice = choice || '';
      pg.prompt = prompt || '';
      pg.round = (pg.round || 1) + 1;
    } else if (action === 'pick_prompt') {
      pg.choice = choice;
      pg.prompt = prompt;
    } else if (action === 'next_turn') {
      pg.currentTurnIdx = players.length > 0 ? ((pg.currentTurnIdx || 0) + 1) % players.length : 0;
      if (letter) pg.letter = letter;
      if (word) {
        pg.lastWord = word;
        pg.usedWords = [...(pg.usedWords || []), word.toLowerCase()].slice(-30);
      }
      pg.lastWinner = '';
      pg.round = (pg.round || 1) + 1;
    } else if (action === 'guess_win') {
      const scores = { ...(pg.scores || {}) };
      const uid = String(req.user._id);
      const pts = Number(req.body.points) || 1;
      scores[uid] = (scores[uid] || 0) + pts;
      if (req.body.drawerId && String(req.body.drawerId) !== uid) {
        scores[String(req.body.drawerId)] = (scores[String(req.body.drawerId)] || 0) + 1;
      }
      pg.scores = scores;
      pg.lastWinner = req.body.banner || `🎉 ${req.user.displayName} won (+${pts})!`;
      pg.drawingDataUrl = '';
      pg.guesses = [];
      pg.currentTurnIdx = players.length > 0 ? ((pg.currentTurnIdx || 0) + 1) % players.length : 0;
      pg.round = (pg.round || 1) + 1;
    } else if (action === 'score') {
      const scores = { ...(pg.scores || {}) };
      const targetId = req.body.playerId || String(req.user._id);
      const delta = Number(req.body.delta) || 1;
      scores[targetId] = Math.max(0, (scores[targetId] || 0) + delta);
      pg.scores = scores;
    }

    message.partyGame = pg;
    message.markModified('partyGame');
    await message.save();

    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('partyGame:updated', {
      chatId: String(chat._id),
      messageId: String(message._id),
      partyGame: message.partyGame,
    });

    return res.json({ success: true, data: { partyGame: message.partyGame } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/:chatId/messages/:messageId/vote
router.post('/:chatId/messages/:messageId/vote', async (req, res) => {
  try {
    const { optionIndex } = req.body;
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id });
    if (!message || !message.poll?.options?.[optionIndex]) {
      return res.status(404).json({ success: false, message: 'Poll option not found.' });
    }

    const uid = String(req.user._id);
    message.poll.options.forEach((opt) => {
      opt.votes = opt.votes.filter((v) => String(v) !== uid);
    });
    message.poll.options[optionIndex].votes.push(req.user._id);
    await message.save();

    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('poll:updated', {
      chatId: String(chat._id),
      messageId: String(message._id),
      poll: message.poll,
    });

    return res.json({ success: true, data: { poll: message.poll } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Scheduled Messages
router.get('/:chatId/scheduled', async (req, res) => {
  try {
    const items = await ScheduledMessage.find({ chatId: req.params.chatId, sender: req.user._id, sent: false }).sort({ sendAt: 1 });
    return res.json({ success: true, data: { scheduled: items } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:chatId/scheduled', async (req, res) => {
  try {
    const { text, sendAt } = req.body;
    if (!text?.trim() || !sendAt) return res.status(400).json({ success: false, message: 'Text and sendAt required.' });
    const item = await ScheduledMessage.create({
      chatId: req.params.chatId,
      sender: req.user._id,
      text: text.trim(),
      sendAt: new Date(sendAt),
    });
    return res.status(201).json({ success: true, data: { scheduled: item } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:chatId/scheduled/:id', async (req, res) => {
  try {
    await ScheduledMessage.deleteOne({ _id: req.params.id, chatId: req.params.chatId, sender: req.user._id, sent: false });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Export Chat History (JSON)
router.get('/:chatId/export', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    const messages = await Message.find({ chatId: chat._id, isDeleted: false }).populate('sender', 'displayName username').sort({ createdAt: 1 });
    return res.json({
      success: true,
      data: {
        exportedAt: new Date().toISOString(),
        chatName: chat.name || 'Direct Chat',
        messages: messages.map((m) => ({
          sender: m.sender?.displayName,
          username: m.sender?.username,
          text: m.text,
          createdAt: m.createdAt,
        })),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Forward, Edit, Delete (10-day DB retention!), React, Pin
router.post('/:chatId/forward', async (req, res) => {
  try {
    const { messageId, targetChatIds = [] } = req.body;
    const orig = await Message.findById(messageId).populate('sender', 'displayName');
    if (!orig || orig.isDeleted) return res.status(404).json({ success: false, message: 'Message not found.' });

    const io = req.app.get('io');
    for (const targetId of targetChatIds) {
      const targetChat = await Chat.findOne({ _id: targetId, participants: req.user._id });
      if (!targetChat) continue;
      let fwd = await Message.create({
        chatId: targetChat._id,
        sender: req.user._id,
        text: orig.text,
        attachments: orig.attachments,
        forwardedFrom: { senderName: orig.sender?.displayName || 'Unknown' },
        readBy: [req.user._id],
      });
      targetChat.lastMessage = fwd._id;
      await targetChat.save();
      fwd = await fwd.populate('sender', 'displayName username avatarColor');
      if (io) targetChat.participants.forEach((uid) => io.to(`user:${uid}`).emit('message:new', { chatId: String(targetChat._id), message: fwd }));
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:chatId/messages/:messageId', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ success: false, message: 'Text required.' });
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id });
    if (!message || String(message.sender) !== String(req.user._id) || message.isDeleted) {
      return res.status(403).json({ success: false, message: 'Cannot edit.' });
    }
    message.text = text.trim();
    message.editedAt = new Date();
    await message.save();
    await message.populate('sender', 'displayName username avatarColor');
    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('message:updated', { chatId: String(chat._id), message });
    return res.json({ success: true, data: { message } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE message: hidden immediately in UI, original data retained in MongoDB for 10 days before auto-purge
router.delete('/:chatId/messages/:messageId', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id });
    if (!message || String(message.sender) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Cannot delete.' });
    }

    moveAttachmentsToPrivateArchive(message.attachments);
    message.isDeleted = true;
    message.deletedReason = 'manual';
    message.deletedAt = new Date();
    message.purgeAt = new Date(Date.now() + TEN_DAYS_MS);
    await message.save();

    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('message:deleted', {
      chatId: String(chat._id),
      messageId: String(message._id),
      deletedReason: 'manual',
    });

    return res.json({ success: true, data: { messageId: String(message._id) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:chatId/messages/:messageId/react', async (req, res) => {
  try {
    const { emoji } = req.body;
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id });
    if (!message || message.isDeleted) return res.status(404).json({ success: false, message: 'Message not found.' });

    const uid = String(req.user._id);
    const idx = message.reactions.findIndex((r) => r.emoji === emoji);
    if (idx === -1) message.reactions.push({ emoji, users: [req.user._id] });
    else {
      const has = message.reactions[idx].users.some((u) => String(u) === uid);
      if (has) {
        message.reactions[idx].users = message.reactions[idx].users.filter((u) => String(u) !== uid);
        if (message.reactions[idx].users.length === 0) message.reactions.splice(idx, 1);
      } else message.reactions[idx].users.push(req.user._id);
    }
    await message.save();
    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('message:reacted', {
      chatId: String(chat._id),
      messageId: String(message._id),
      reactions: message.reactions,
    });
    return res.json({ success: true, data: { reactions: message.reactions } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/chats/:chatId/messages/:messageId/save (Snapchat-style Save / Unsave in Chat)
router.post('/:chatId/messages/:messageId/save', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });

    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id, isDeleted: false });
    if (!message) return res.status(404).json({ success: false, message: 'Message not found.' });

    const uid = String(req.user._id);
    const alreadySaved = (message.savedBy || []).some((id) => String(id) === uid);
    if (alreadySaved) {
      message.savedBy = (message.savedBy || []).filter((id) => String(id) !== uid);
    } else {
      message.savedBy = [...(message.savedBy || []), req.user._id];
    }

    if (message.savedBy.length > 0) {
      message.expiresAt = null;
      message.purgeAt = null;
    } else if (chat.disappearingSeconds > 0) {
      const exp = new Date(Date.now() + chat.disappearingSeconds * 1000);
      message.expiresAt = exp;
      message.purgeAt = new Date(exp.getTime() + TEN_DAYS_MS);
    }

    await message.save();
    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('message:saved', {
      chatId: String(chat._id),
      messageId: String(message._id),
      savedBy: message.savedBy.map(String),
    });

    return res.json({ success: true, data: { savedBy: message.savedBy.map(String), saved: !alreadySaved } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:chatId/pin', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    chat.pinnedMessage = req.body.messageId || null;
    await chat.save();
    const populated = await chat.populate({ path: 'pinnedMessage', populate: { path: 'sender', select: 'displayName username' } });
    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('chat:pinned', {
      chatId: String(chat._id),
      pinnedMessage: populated.pinnedMessage,
    });
    return res.json({ success: true, data: { pinnedMessage: populated.pinnedMessage } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Generate or return Channel Webhook Token
router.post('/:chatId/webhook/generate', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    if ((chat.isGroup || chat.isChannel) && !chat.admins.some((id) => String(id) === String(req.user._id))) {
      return res.status(403).json({ success: false, message: 'Only admins can manage webhooks.' });
    }
    if (!chat.webhookToken || req.body.regenerate) {
      chat.webhookToken = crypto.randomBytes(16).toString('hex');
      await chat.save();
    }
    return res.json({ success: true, data: { webhookToken: chat.webhookToken } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Start Daily Standup Check-In Card
router.post('/:chatId/standup', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    let msg = await Message.create({
      chatId: chat._id,
      sender: req.user._id,
      text: '',
      standup: {
        title: req.body.title || `Daily Standup · ${new Date().toLocaleDateString()}`,
        entries: [],
      },
      deliveredTo: [req.user._id],
      readBy: [req.user._id],
    });
    chat.lastMessage = msg._id;
    await chat.save();
    msg = await msg.populate('sender', 'displayName username avatarColor');
    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('message:new', { chatId: String(chat._id), message: msg });
    return res.status(201).json({ success: true, data: { message: msg } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Submit/Update Standup Entry
router.post('/:chatId/messages/:messageId/standup', async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.chatId, participants: req.user._id });
    if (!chat) return res.status(404).json({ success: false, message: 'Chat not found.' });
    const message = await Message.findOne({ _id: req.params.messageId, chatId: chat._id });
    if (!message || !message.standup) return res.status(404).json({ success: false, message: 'Standup card not found.' });

    const { yesterday = '', today = '', blockers = 'None' } = req.body;
    const entries = Array.isArray(message.standup.entries) ? [...message.standup.entries] : [];
    const uid = String(req.user._id);
    const nextEntry = {
      userId: uid,
      name: req.user.displayName,
      yesterday: yesterday.trim(),
      today: today.trim(),
      blockers: blockers.trim() || 'None',
      updatedAt: new Date().toISOString(),
    };
    const idx = entries.findIndex((e) => e.userId === uid);
    if (idx >= 0) entries[idx] = nextEntry;
    else entries.push(nextEntry);

    message.standup = { ...message.standup, entries };
    message.markModified('standup');
    await message.save();

    req.app.get('io')?.to(chat.participants.map((u) => `user:${u}`)).emit('standup:updated', {
      chatId: String(chat._id),
      messageId: String(message._id),
      standup: message.standup,
    });
    return res.json({ success: true, data: { standup: message.standup } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
