import { Router } from 'express';
import User from '../models/User.js';
import FriendRequest from '../models/FriendRequest.js';
import Chat from '../models/Chat.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

function publicProfile(user) {
  return {
    id: String(user._id),
    displayName: user.displayName,
    username: user.username,
    friendCode: user.friendCode,
    bio: user.bio,
    moodStatus: user.moodStatus || '',
    avatarColor: user.avatarColor,
    avatarUrl: user.avatarUrl || null,
    isOnline: user.isOnline,
    lastSeen: user.privacy?.showLastSeen ? user.lastSeen : null,
  };
}

// GET /api/users/search
router.get('/search', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const method = (req.query.method || 'all').trim();
    if (!q) return res.json({ success: true, data: { users: [] } });

    const cleanTerm = q.replace(/^@/, '');
    const regex = new RegExp(cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const cleanPhone = q.replace(/[\s()-]/g, '');

    const orFilters = [];
    if (method === 'all' || method === 'username') {
      orFilters.push({ username: regex });
      orFilters.push({ displayName: regex });
    }
    if (method === 'all' || method === 'friendCode') {
      orFilters.push({ friendCode: q.toUpperCase() });
    }
    if (method === 'all' || method === 'email') {
      orFilters.push({ email: q.toLowerCase(), 'privacy.findByEmail': true });
    }
    if ((method === 'all' || method === 'phone') && cleanPhone.length >= 4) {
      orFilters.push({ phone: cleanPhone, 'privacy.findByPhone': true });
    }

    const blockedSet = (req.user.blockedUsers || []).map((id) => id);

    const users = await User.find({
      _id: { $ne: req.user._id, $nin: blockedSet },
      blockedUsers: { $ne: req.user._id },
      $or: orFilters,
    }).limit(20);

    const friendIds = new Set(req.user.friends.map((id) => String(id)));
    const pendingRequests = await FriendRequest.find({
      status: 'pending',
      $or: [{ from: req.user._id }, { to: req.user._id }],
    });

    const results = users.map((u) => {
      const uid = String(u._id);
      const isFriend = friendIds.has(uid);
      const sentReq = pendingRequests.find((r) => String(r.from) === String(req.user._id) && String(r.to) === uid);
      const receivedReq = pendingRequests.find((r) => String(r.to) === String(req.user._id) && String(r.from) === uid);

      return {
        ...publicProfile(u),
        relationship: isFriend ? 'friend' : sentReq ? 'request_sent' : receivedReq ? 'request_received' : 'none',
        requestId: receivedReq ? String(receivedReq._id) : sentReq ? String(sentReq._id) : null,
      };
    });

    return res.json({ success: true, data: { users: results } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/friends
router.get('/friends', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('friends');
    return res.json({ success: true, data: { friends: (user?.friends || []).map(publicProfile) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/friends/requests
router.get('/friends/requests', async (req, res) => {
  try {
    const incoming = await FriendRequest.find({ to: req.user._id, status: 'pending' }).populate('from');
    const outgoing = await FriendRequest.find({ from: req.user._id, status: 'pending' }).populate('to');
    return res.json({
      success: true,
      data: {
        incoming: incoming.map((r) => ({ id: String(r._id), method: r.method, user: publicProfile(r.from) })),
        outgoing: outgoing.map((r) => ({ id: String(r._id), method: r.method, user: publicProfile(r.to) })),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/friends/request
router.post('/friends/request', async (req, res) => {
  try {
    const { targetUserId, method = 'username' } = req.body;
    if (!targetUserId || targetUserId === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Invalid target user.' });
    }
    const target = await User.findById(targetUserId);
    if (!target) return res.status(404).json({ success: false, message: 'User not found.' });

    if (
      target.blockedUsers?.some((id) => String(id) === String(req.user._id)) ||
      req.user.blockedUsers?.some((id) => String(id) === String(target._id))
    ) {
      return res.status(403).json({ success: false, message: 'Cannot send request to this user.' });
    }

    if (req.user.friends.some((id) => String(id) === String(target._id))) {
      return res.status(400).json({ success: false, message: 'Already friends.' });
    }

    const existing = await FriendRequest.findOne({
      $or: [
        { from: req.user._id, to: target._id },
        { from: target._id, to: req.user._id },
      ],
    });
    if (existing && existing.status === 'pending') {
      return res.status(409).json({ success: false, message: 'Pending request already exists.' });
    }

    const request = existing
      ? await FriendRequest.findByIdAndUpdate(
          existing._id,
          { from: req.user._id, to: target._id, status: 'pending', method },
          { new: true }
        )
      : await FriendRequest.create({ from: req.user._id, to: target._id, method });

    req.app.get('io')?.to(`user:${target._id}`).emit('friend:request', {
      id: String(request._id),
      from: publicProfile(req.user),
    });

    return res.status(201).json({ success: true, data: { request } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/friends/requests/:id/respond
router.post('/friends/requests/:id/respond', async (req, res) => {
  try {
    const { action } = req.body;
    const request = await FriendRequest.findById(req.params.id);
    if (!request || String(request.to) !== String(req.user._id) || request.status !== 'pending') {
      return res.status(404).json({ success: false, message: 'Pending friend request not found.' });
    }
    if (action === 'reject') {
      request.status = 'rejected';
      await request.save();
      return res.json({ success: true, message: 'Declined.' });
    }
    request.status = 'accepted';
    await request.save();

    await User.findByIdAndUpdate(req.user._id, { $addToSet: { friends: request.from } });
    await User.findByIdAndUpdate(request.from, { $addToSet: { friends: req.user._id } });

    let chat = await Chat.findOne({ isGroup: false, participants: { $all: [req.user._id, request.from], $size: 2 } });
    if (!chat) {
      chat = await Chat.create({ isGroup: false, participants: [req.user._id, request.from] });
    }

    req.app.get('io')?.to(`user:${request.from}`).emit('friend:accepted', {
      user: publicProfile(req.user),
      chatId: String(chat._id),
    });

    return res.json({ success: true, data: { chatId: String(chat._id) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/blocked
router.get('/blocked', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('blockedUsers');
    return res.json({ success: true, data: { blocked: (user?.blockedUsers || []).map(publicProfile) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/block/:userId
router.post('/block/:userId', async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { blockedUsers: req.params.userId },
      $pull: { friends: req.params.userId },
    });
    return res.json({ success: true, message: 'User blocked.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/unblock/:userId
router.post('/unblock/:userId', async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $pull: { blockedUsers: req.params.userId } });
    return res.json({ success: true, message: 'User unblocked.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/users/chats/:chatId/preference (pin, favorite, lock, mute, archive)
router.post('/chats/:chatId/preference', async (req, res) => {
  try {
    const { action } = req.body; // 'pin' | 'favorite' | 'lock' | 'mute' | 'archive'
    const fieldMap = { pin: 'pinnedChats', favorite: 'favoriteChats', lock: 'lockedChats', mute: 'mutedChats', archive: 'archivedChats' };
    const field = fieldMap[action];
    if (!field) return res.status(400).json({ success: false, message: 'Invalid action.' });

    const chatId = req.params.chatId;
    const exists = (req.user[field] || []).some((id) => String(id) === chatId);
    const update = exists ? { $pull: { [field]: chatId } } : { $addToSet: { [field]: chatId } };
    const updated = await User.findByIdAndUpdate(req.user._id, update, { new: true });

    return res.json({
      success: true,
      data: {
        pinnedChats: (updated.pinnedChats || []).map(String),
        favoriteChats: (updated.favoriteChats || []).map(String),
        lockedChats: (updated.lockedChats || []).map(String),
        mutedChats: (updated.mutedChats || []).map(String),
        archivedChats: (updated.archivedChats || []).map(String),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/users/privacy
router.patch('/privacy', async (req, res) => {
  try {
    const { findByEmail, findByPhone, showLastSeen, displayName, bio, moodStatus, avatarUrl } = req.body;
    const updates = {};
    if (typeof displayName === 'string' && displayName.trim()) updates.displayName = displayName.trim();
    if (typeof bio === 'string') updates.bio = bio.trim().slice(0, 200);
    if (typeof moodStatus === 'string') updates.moodStatus = moodStatus.trim().slice(0, 60);
    if (typeof avatarUrl === 'string' || avatarUrl === null) updates.avatarUrl = avatarUrl;
    if (typeof findByEmail === 'boolean') updates['privacy.findByEmail'] = findByEmail;
    if (typeof findByPhone === 'boolean') updates['privacy.findByPhone'] = findByPhone;
    if (typeof showLastSeen === 'boolean') updates['privacy.showLastSeen'] = showLastSeen;

    const updated = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true });
    return res.json({
      success: true,
      data: {
        user: {
          id: String(updated._id),
          displayName: updated.displayName,
          username: updated.username,
          friendCode: updated.friendCode,
          email: updated.email || null,
          phone: updated.phone || null,
          bio: updated.bio,
          moodStatus: updated.moodStatus || '',
          avatarColor: updated.avatarColor,
          avatarUrl: updated.avatarUrl || null,
          privacy: updated.privacy,
          twoFactorEnabled: Boolean(updated.twoFactorEnabled),
          pinnedChats: (updated.pinnedChats || []).map(String),
          favoriteChats: (updated.favoriteChats || []).map(String),
          lockedChats: (updated.lockedChats || []).map(String),
          mutedChats: (updated.mutedChats || []).map(String),
          archivedChats: (updated.archivedChats || []).map(String),
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
