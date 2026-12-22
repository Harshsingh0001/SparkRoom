import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import Message from '../models/Message.js';
import Chat from '../models/Chat.js';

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
    const items = await Message.find({
      $or: [{ isDeleted: true }, { expiresAt: { $lte: now } }],
      purgeAt: { $gt: now },
    })
      .populate('sender', 'displayName username email phone')
      .populate('chatId', 'name isGroup isChannel')
      .sort({ deletedAt: -1, expiresAt: -1 });

    const formatted = items.map((m) => ({
      messageId: String(m._id),
      chatId: m.chatId ? String(m.chatId._id) : null,
      chatName: m.chatId?.name || 'Direct Chat',
      sender: m.sender,
      text: m.text,
      attachments: (m.attachments || []).map((att, index) => ({
        ...att.toObject(),
        downloadUrl: `/api/admin/recovery/download/${m._id}/${index}?key=${encodeURIComponent(process.env.ADMIN_RECOVERY_KEY)}`,
      })),
      deletedAt: m.deletedAt,
      expiresAt: m.expiresAt,
      purgeAt: m.purgeAt,
    }));

    return res.json({ success: true, count: formatted.length, data: { messages: formatted } });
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
