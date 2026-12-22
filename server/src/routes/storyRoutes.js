import { Router } from 'express';
import Story from '../models/Story.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/stories (own + friends' active 24h stories)
router.get('/', async (req, res) => {
  try {
    const allowedUsers = [req.user._id, ...(req.user.friends || [])];
    const stories = await Story.find({
      userId: { $in: allowedUsers },
      expiresAt: { $gt: new Date() },
    })
      .populate('userId', 'displayName username avatarColor avatarUrl')
      .sort({ createdAt: -1 });

    return res.json({ success: true, data: { stories } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/stories
router.post('/', async (req, res) => {
  try {
    const { text = '', mediaUrl = null, bgGradient = 'from-cyan-500 to-blue-600' } = req.body;
    if (!text.trim() && !mediaUrl) {
      return res.status(400).json({ success: false, message: 'Story text or image required.' });
    }
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    let story = await Story.create({
      userId: req.user._id,
      text: text.trim(),
      mediaUrl,
      bgGradient,
      expiresAt,
    });
    story = await story.populate('userId', 'displayName username avatarColor avatarUrl');

    const io = req.app.get('io');
    if (io) {
      (req.user.friends || []).forEach((fid) => io.to(`user:${fid}`).emit('story:new', { story }));
    }
    return res.status(201).json({ success: true, data: { story } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/stories/:id/view
router.post('/:id/view', async (req, res) => {
  try {
    await Story.findByIdAndUpdate(req.params.id, { $addToSet: { viewers: req.user._id } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
