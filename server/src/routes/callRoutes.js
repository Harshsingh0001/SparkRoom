import { Router } from 'express';
import CallLog from '../models/CallLog.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/calls
router.get('/', async (req, res) => {
  try {
    const calls = await CallLog.find({
      $or: [{ caller: req.user._id }, { callee: req.user._id }],
    })
      .populate('caller', 'displayName username avatarColor avatarUrl')
      .populate('callee', 'displayName username avatarColor avatarUrl')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({ success: true, data: { calls } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/calls
router.post('/', async (req, res) => {
  try {
    const { calleeId, isVideo = false, status = 'completed' } = req.body;
    if (!calleeId) return res.status(400).json({ success: false, message: 'calleeId required.' });
    const log = await CallLog.create({
      caller: req.user._id,
      callee: calleeId,
      isVideo: Boolean(isVideo),
      status,
    });
    return res.status(201).json({ success: true, data: { call: log } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
