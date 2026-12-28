import { Router } from 'express';
import Task from '../models/Task.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const TASK_POPULATE = [
  { path: 'createdBy', select: 'displayName username avatarColor avatarUrl' },
  { path: 'assignedTo', select: 'displayName username avatarColor avatarUrl' },
  { path: 'assignees', select: 'displayName username avatarColor avatarUrl' },
  { path: 'subtasks.assignedTo', select: 'displayName username avatarColor avatarUrl' },
  { path: 'comments.author', select: 'displayName username avatarColor avatarUrl' },
];

// GET /api/tasks
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({
      $or: [
        { createdBy: req.user._id },
        { assignedTo: req.user._id },
        { assignees: req.user._id },
        { 'subtasks.assignedTo': req.user._id },
      ],
    })
      .populate(TASK_POPULATE)
      .sort({ createdAt: -1 })
      .limit(150);

    return res.json({ success: true, data: { tasks } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/tasks
router.post('/', async (req, res) => {
  try {
    const {
      title, description = '', assignedTo, assignees = [], subtasks = [],
      priority = 'medium', dueDate = null, chatId = null,
    } = req.body;
    if (!title?.trim()) return res.status(400).json({ success: false, message: 'Task title is required.' });

    const cleanAssignees = Array.isArray(assignees) && assignees.length > 0
      ? [...new Set(assignees.map(String))]
      : [String(assignedTo || req.user._id)];

    const cleanSubtasks = Array.isArray(subtasks)
      ? subtasks
          .filter((s) => s.title?.trim() && s.assignedTo)
          .map((s) => ({
            title: s.title.trim(),
            assignedTo: s.assignedTo,
            done: Boolean(s.done),
            dueDate: s.dueDate ? new Date(s.dueDate) : null,
          }))
      : [];

    const task = await Task.create({
      title: title.trim(),
      description: description.trim(),
      chatId: chatId || null,
      createdBy: req.user._id,
      assignedTo: cleanAssignees[0] || req.user._id,
      assignees: cleanAssignees,
      subtasks: cleanSubtasks,
      priority,
      dueDate: dueDate ? new Date(dueDate) : null,
    });

    const populated = await task.populate(TASK_POPULATE);

    const io = req.app.get('io');
    const targets = [...new Set([String(task.createdBy), ...cleanAssignees])].map((id) => `user:${id}`);
    io?.to(targets).emit('task:updated', { task: populated });

    return res.status(201).json({ success: true, data: { task: populated } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/tasks/:taskId
router.patch('/:taskId', async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.taskId,
      $or: [
        { createdBy: req.user._id },
        { assignedTo: req.user._id },
        { assignees: req.user._id },
        { 'subtasks.assignedTo': req.user._id },
      ],
    });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });

    const {
      title, description, status, priority, assignedTo, assignees, dueDate,
      toggleSubtaskId, addSubtask, deleteSubtaskId, addComment,
    } = req.body;
    if (typeof title === 'string' && title.trim()) task.title = title.trim();
    if (typeof description === 'string') task.description = description.trim();
    if (['todo', 'in_progress', 'done'].includes(status)) task.status = status;
    if (['low', 'medium', 'high'].includes(priority)) task.priority = priority;
    if (assignedTo) task.assignedTo = assignedTo;
    if (Array.isArray(assignees)) task.assignees = assignees;
    if (dueDate !== undefined) {
      task.dueDate = dueDate ? new Date(dueDate) : null;
      task.reminded1h = false;
      task.remindedOverdue = false;
    }

    if (toggleSubtaskId) {
      const sub = task.subtasks.id(toggleSubtaskId);
      if (sub) sub.done = !sub.done;
    }
    if (addSubtask?.title?.trim()) {
      task.subtasks.push({
        title: addSubtask.title.trim(),
        assignedTo: addSubtask.assignedTo || task.assignedTo || req.user._id,
        done: false,
      });
    }
    if (deleteSubtaskId) {
      task.subtasks.pull(deleteSubtaskId);
    }
    if (typeof addComment === 'string' && addComment.trim()) {
      task.comments.push({ author: req.user._id, text: addComment.trim(), createdAt: new Date() });
    }

    await task.save();
    const populated = await task.populate(TASK_POPULATE);

    const io = req.app.get('io');
    const targets = [...new Set([String(task.createdBy), String(task.assignedTo), ...(task.assignees || []).map(String)])].map((id) => `user:${id}`);
    io?.to(targets).emit('task:updated', { task: populated });

    return res.json({ success: true, data: { task: populated } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/tasks/:taskId
router.delete('/:taskId', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.taskId,
      $or: [{ createdBy: req.user._id }, { assignedTo: req.user._id }, { assignees: req.user._id }],
    });
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
    return res.json({ success: true, message: 'Task deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
