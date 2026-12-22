import { Router } from 'express';
import Event from '../models/Event.js';
import Chat from '../models/Chat.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/events
router.get('/', async (req, res) => {
  try {
    const events = await Event.find({
      $or: [{ createdBy: req.user._id }, { participants: req.user._id }],
    })
      .populate('createdBy', 'displayName username')
      .sort({ startAt: 1 })
      .limit(100);
    return res.json({ success: true, data: { events } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/events
router.post('/', async (req, res) => {
  try {
    const { title, notes = '', chatId = null, startAt } = req.body;
    if (!title?.trim() || !startAt) {
      return res.status(400).json({ success: false, message: 'Event title and start time are required.' });
    }

    let participants = [req.user._id];
    if (chatId) {
      const chat = await Chat.findOne({ _id: chatId, participants: req.user._id });
      if (chat) participants = chat.participants;
    }

    const event = await Event.create({
      title: title.trim(),
      notes: notes.trim(),
      chatId: chatId || null,
      createdBy: req.user._id,
      participants,
      startAt: new Date(startAt),
    });

    const populated = await event.populate('createdBy', 'displayName username');
    req.app.get('io')?.to(participants.map((u) => `user:${u}`)).emit('event:created', { event: populated });

    return res.status(201).json({ success: true, data: { event: populated } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/events/:id
router.delete('/:id', async (req, res) => {
  try {
    const ev = await Event.findOneAndDelete({
      _id: req.params.id,
      $or: [{ createdBy: req.user._id }, { participants: req.user._id }],
    });
    if (!ev) return res.status(404).json({ success: false, message: 'Event not found.' });
    return res.json({ success: true, message: 'Event removed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
