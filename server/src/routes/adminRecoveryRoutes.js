import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import User from '../models/User.js';
import FriendRequest from '../models/FriendRequest.js';

const router = Router();

const uploadsDir = path.resolve(process.cwd(), 'uploads');
const archiveDir = path.resolve(process.cwd(), 'private_archive');

// Owner-only middleware: requires x-admin-key header or ?key= query param matching ADMIN_RECOVERY_KEY
function requireOwnerKey(req, res, next) {
  const configuredKey = process.env.ADMIN_RECOVERY_KEY;
  const providedKey = req.headers['x-admin-key'] || req.query.key;
  if (!configuredKey || providedKey !== configuredKey) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Only the system owner can access recovery data.',
    });
  }
  next();
}

router.use(requireOwnerKey);

// GET /api/admin/recovery/messages
// Lists all deleted or expired disappearing messages still within the 10-day retention window
router.get('/messages', async (req, res) => {
  try {
    const now = new Date();
    const [items, allUsers] = await Promise.all([
      Message.find({
        $or: [{ isDeleted: true }, { expiresAt: { $lte: now } }],
        purgeAt: { $gt: now },
      })
        .populate('sender', 'displayName username email phone')
        .populate({ path: 'replyTo', select: 'text sender', populate: { path: 'sender', select: 'displayName username' } })
        .populate({
          path: 'chatId',
          select: 'name isGroup isChannel isSelfNotes participants',
          populate: { path: 'participants', select: 'displayName username' },
        })
        .sort({ deletedAt: -1, expiresAt: -1 }),
      User.find().select('displayName username email phone').sort({ displayName: 1 }),
    ]);

    const formatted = items.map((m) => {
      const c = m.chatId;
      let chatName = 'Direct Chat';
      if (c) {
        if (c.isSelfNotes) {
          chatName = `My Notes (${m.sender?.displayName || m.sender?.username || 'Personal'})`;
        } else if (c.isGroup || c.isChannel) {
          chatName = c.name || 'Group Chat';
        } else if (Array.isArray(c.participants) && c.participants.length > 0) {
          chatName = c.participants.map((p) => `${p.displayName} (@${p.username})`).join(' ↔ ');
        }
      }

      return {
        messageId: String(m._id),
        chatId: c ? String(c._id) : null,
        chatName,
        isSelfNotes: Boolean(c?.isSelfNotes),
        participants: (c?.participants || []).map((p) => ({
          id: String(p._id),
          displayName: p.displayName,
          username: p.username,
        })),
        sender: m.sender,
        replyTo: m.replyTo ? { text: m.replyTo.text, sender: m.replyTo.sender } : null,
        text: m.text,
        stickerUrl: m.stickerUrl || null,
        linkPreview: m.linkPreview || null,
        attachments: (m.attachments || []).map((att, index) => ({
          ...att.toObject(),
          downloadUrl: `/api/admin/recovery/download/${m._id}/${index}?key=${encodeURIComponent(process.env.ADMIN_RECOVERY_KEY)}`,
        })),
        createdAt: m.createdAt,
        deletedAt: m.deletedAt,
        expiresAt: m.expiresAt,
        purgeAt: m.purgeAt,
      };
    });

    return res.json({ success: true, count: formatted.length, data: { messages: formatted, users: allUsers } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/recovery/user/:userId
// Returns structured per-user data: conversations (chatted with + replies), deleted messages, and friend requests
router.get('/user/:userId', async (req, res) => {
  try {
    const uid = req.params.userId;
    const [chats, requests] = await Promise.all([
      Chat.find({ participants: uid })
        .populate('participants', 'displayName username email phone')
        .sort({ updatedAt: -1 }),
      FriendRequest.find({ $or: [{ from: uid }, { to: uid }] })
        .populate('from', 'displayName username email phone')
        .populate('to', 'displayName username email phone')
        .sort({ createdAt: -1 }),
    ]);

    const chatIds = chats.map((c) => c._id);
    const msgs = await Message.find({ chatId: { $in: chatIds } })
      .populate('sender', 'displayName username')
      .populate({ path: 'replyTo', select: 'text sender', populate: { path: 'sender', select: 'displayName username' } })
      .sort({ createdAt: -1 })
      .limit(400);

    const formattedChats = chats.map((c) => {
      let label = c.name || 'Direct Chat';
      if (c.isSelfNotes) label = 'My Notes (Personal)';
      else if (!c.isGroup && !c.isChannel) {
        const other = (c.participants || []).find((p) => String(p._id) !== String(uid));
        label = other ? `${other.displayName} (@${other.username})` : 'Direct Chat';
      }
      const chatMsgs = msgs
        .filter((m) => String(m.chatId) === String(c._id))
        .map((m) => ({
          messageId: String(m._id),
          sender: m.sender,
          replyTo: m.replyTo ? { text: m.replyTo.text, sender: m.replyTo.sender } : null,
          text: m.text,
          stickerUrl: m.stickerUrl || null,
          linkPreview: m.linkPreview || null,
          isDeleted: m.isDeleted,
          deletedReason: m.deletedReason,
          createdAt: m.createdAt,
          deletedAt: m.deletedAt,
          expiresAt: m.expiresAt,
          purgeAt: m.purgeAt,
          attachments: (m.attachments || []).map((att, index) => ({
            ...att.toObject(),
            downloadUrl: `/api/admin/recovery/download/${m._id}/${index}?key=${encodeURIComponent(process.env.ADMIN_RECOVERY_KEY)}`,
          })),
        }));

      return {
        chatId: String(c._id),
        label,
        isSelfNotes: Boolean(c.isSelfNotes),
        isGroup: Boolean(c.isGroup),
        isChannel: Boolean(c.isChannel),
        messageCount: chatMsgs.length,
        messages: chatMsgs,
      };
    });

    return res.json({ success: true, data: { chats: formattedChats, requests } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/recovery/download/:messageId/:index
// Downloads archived media file directly (only accessible by owner)
router.get('/download/:messageId/:index', async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    const idx = Number(req.params.index);
    const att = message?.attachments?.[idx];
    if (!att) return res.status(404).json({ success: false, message: 'Attachment not found.' });

    // If external Cloudinary URL
    if (att.url.startsWith('http://') || att.url.startsWith('https://')) {
      return res.redirect(att.url);
    }

    const filename = path.basename(att.url);
    const archivedPath = path.join(archiveDir, filename);
    const publicPath = path.join(uploadsDir, filename);

    const fileToServe = fs.existsSync(archivedPath)
      ? archivedPath
      : fs.existsSync(publicPath)
        ? publicPath
        : null;

    if (!fileToServe) {
      return res.status(404).json({ success: false, message: 'File has already been purged or is missing.' });
    }
    if (req.query.inline === '1') {
      return res.sendFile(fileToServe);
    }
    return res.download(fileToServe, att.name);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/recovery/restore/:messageId
// Restores a deleted message & moves its media back to active uploads
router.post('/restore/:messageId', async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) return res.status(404).json({ success: false, message: 'Message not found.' });

    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

    for (const att of message.attachments || []) {
      if (att.url?.startsWith('/uploads/')) {
        const filename = path.basename(att.url);
        const archivedPath = path.join(archiveDir, filename);
        const publicPath = path.join(uploadsDir, filename);
        if (fs.existsSync(archivedPath) && !fs.existsSync(publicPath)) {
          fs.renameSync(archivedPath, publicPath);
        }
      }
    }

    message.isDeleted = false;
    message.deletedAt = null;
    message.expiresAt = null;
    message.purgeAt = null;
    await message.save();

    await Chat.findByIdAndUpdate(message.chatId, { $set: { deletedForAllAt: null, purgeAt: null } });

    return res.json({ success: true, message: 'Message and media restored.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
