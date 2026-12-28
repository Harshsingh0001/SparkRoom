import React, { useEffect, useState } from 'react';
import {
  X, CheckSquare, Plus, Trash2, Calendar, Flag, User, LayoutGrid, List, Users, ArrowRight, Check, MessageSquare, Send,
} from 'lucide-react';
import { taskAPI } from '../services/api';

const PRIORITY_BADGE = {
  low: 'bg-[#f4f1ea] text-[#6c7065] border-[#1f281a]/25',
  medium: 'bg-[#f1fa9c] text-[#181b15] border-[#1f281a]',
  high: 'bg-[#f25c3b] text-white border-[#1f281a]',
};

const COLUMNS = [
  { id: 'todo', label: 'To Do', next: 'in_progress', nextLabel: 'Start' },
  { id: 'in_progress', label: 'In Progress', next: 'done', nextLabel: 'Complete' },
  { id: 'done', label: 'Done', next: 'todo', nextLabel: 'Reopen' },
];

export default function TasksModal({ user, friends, chats = [], defaultAssigneeId = '', defaultChatId = null, onClose }) {
  const [tasks, setTasks] = useState([]);
  const [viewMode, setViewMode] = useState('kanban');
  const [filter, setFilter] = useState('all');
  const [teamChatId, setTeamChatId] = useState(defaultChatId || 'all');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAssignees, setSelectedAssignees] = useState(() => (defaultAssigneeId ? [defaultAssigneeId] : [user.id]));
  const [subtasks, setSubtasks] = useState([]);
  const [subTitle, setSubTitle] = useState('');
  const [subAssignee, setSubAssignee] = useState(defaultAssigneeId || user.id);
  const [subDue, setSubDue] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState(defaultChatId || '');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newComment, setNewComment] = useState('');

  const teams = chats.filter((c) => c.isGroup || c.isChannel);
  const allPeople = [{ id: user.id, displayName: `${user.displayName} (Me)`, username: user.username }, ...friends];

  const loadTasks = async () => {
    const res = await taskAPI.getTasks();
    setTasks(res.data?.tasks || []);
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const toggleAssignee = (id) => {
    setSelectedAssignees((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addSubtask = () => {
    if (!subTitle.trim()) return;
    setSubtasks((prev) => [...prev, { title: subTitle.trim(), assignedTo: subAssignee, dueDate: subDue || null }]);
    setSubTitle('');
    setSubDue('');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      setSaving(true);
      await taskAPI.createTask({
        title: title.trim(),
        description: description.trim(),
        assignees: selectedAssignees.length > 0 ? selectedAssignees : [user.id],
        subtasks,
        priority,
        dueDate: dueDate || null,
        chatId: selectedTeamId || null,
      });
      setTitle('');
      setDescription('');
      setDueDate('');
      setSubtasks([]);
      setShowForm(false);
      await loadTasks();
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (taskId, nextStatus) => {
    const res = await taskAPI.updateTask(taskId, { status: nextStatus });
    setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
  };

  const toggleSubtask = async (taskId, subtaskId) => {
    const res = await taskAPI.updateTask(taskId, { toggleSubtaskId: subtaskId });
    setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
  };

  const removeTask = async (taskId) => {
    await taskAPI.deleteTask(taskId);
    setTasks((prev) => prev.filter((t) => t._id !== taskId));
  };

  const visibleTasks = tasks.filter((t) => {
    const isMine = String(t.assignedTo?._id) === String(user.id) || t.assignees?.some((a) => String(a._id) === String(user.id));
    const isOverdue = Boolean(t.dueDate && new Date(t.dueDate).getTime() < Date.now() && t.status !== 'done');
    if (filter === 'mine' && !isMine) return false;
    if (filter === 'overdue' && !isOverdue) return false;
    if (filter === 'high' && t.priority !== 'high') return false;
    if (filter === 'created' && String(t.createdBy?._id) !== String(user.id)) return false;
    if (teamChatId !== 'all' && String(t.chatId || '') !== String(teamChatId)) return false;
    return true;
  });

  const activeTask = tasks.find((t) => t._id === activeTaskId) || null;

  const totalCount = visibleTasks.length;
  const doneCount = visibleTasks.filter((t) => t.status === 'done').length;
  const inProgressCount = visibleTasks.filter((t) => t.status === 'in_progress').length;
  const highCount = visibleTasks.filter((t) => t.priority === 'high' && t.status !== 'done').length;
  const progressPct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#1f281a]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-[#fdfcf9] border-2 border-[#1f281a] rounded-2xl shadow-2xl overflow-hidden text-[#181b15]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1f281a]/20">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-[#f25c3b]" /> Advanced Team Tasks &amp; Kanban
            </h2>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="px-3 py-1 rounded-xl bg-[#f25c3b] hover:bg-[#df4c2c] text-white text-xs font-semibold flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Multi-Member Task
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setViewMode('kanban')} className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 font-semibold ${viewMode === 'kanban' ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-white border-[#1f281a]/25'}`}><LayoutGrid className="w-3.5 h-3.5" /> Kanban</button>
            <button onClick={() => setViewMode('list')} className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 font-semibold ${viewMode === 'list' ? 'bg-[#f1fa9c] border-[#1f281a]' : 'bg-white border-[#1f281a]/25'}`}><List className="w-3.5 h-3.5" /> List</button>
            <button onClick={onClose} className="ml-2 text-[#6c7065] hover:text-[#181b15]"><X className="w-5 h-5" /></button>
          </div>
        </div>

        {/* Overview Progress Bar & Team Filter */}
        <div className="px-5 py-3 bg-[#f4f1ea] border-b border-[#1f281a]/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <div className="flex-1">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                <span>Overview Progress ({doneCount}/{totalCount} Done)</span>
                <span className="text-[#f25c3b]">{progressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-white border border-[#1f281a]/30 overflow-hidden">
                <div className="h-full bg-[#1f281a] transition-all" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <span className="px-2 py-0.5 rounded-lg bg-[#f1fa9c] border border-[#1f281a]/40">{inProgressCount} Active</span>
              {highCount > 0 && <span className="px-2 py-0.5 rounded-lg bg-[#f25c3b] text-white">{highCount} High</span>}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Users className="w-3.5 h-3.5 text-[#f25c3b]" />
            <select value={teamChatId} onChange={(e) => setTeamChatId(e.target.value)} className="px-2.5 py-1 bg-white border border-[#1f281a]/40 rounded-lg text-xs font-medium focus:outline-none">
              <option value="all">All Teams &amp; Direct</option>
              {teams.map((tm) => <option key={tm._id} value={tm._id}>{tm.isChannel ? '📢 ' : '👥 '}{tm.name}</option>)}
            </select>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-2.5 py-1 bg-white border border-[#1f281a]/40 rounded-lg text-xs font-medium focus:outline-none">
              <option value="all">All Tasks</option>
              <option value="mine">Assigned to Me</option>
              <option value="overdue">Overdue</option>
              <option value="high">High Priority</option>
              <option value="created">Assigned by Me</option>
            </select>
          </div>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          {showForm && (
            <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-[#f4f1ea] border-[1.5px] border-[#1f281a] space-y-3">
              <div className="text-xs font-bold flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Plus className="w-3.5 h-3.5 text-[#f25c3b]" /> Assign Detailed Task to Multiple Team Members</span>
                <button type="button" onClick={() => setSelectedAssignees(allPeople.map((p) => p.id))} className="text-[11px] text-[#f25c3b] hover:underline">Select All ({allPeople.length})</button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Project / Task Title..." className="col-span-2 px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none" />
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Full instructions, acceptance criteria, or deliverables (up to 2000 chars)..." className="col-span-2 px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none" />

                <select value={selectedTeamId} onChange={(e) => setSelectedTeamId(e.target.value)} className="px-3 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none">
                  <option value="">Team: Personal / Direct</option>
                  {teams.map((tm) => <option key={tm._id} value={tm._id}>Team: {tm.name}</option>)}
                </select>

                <div className="flex gap-2">
                  <select value={priority} onChange={(e) => setPriority(e.target.value)} className="flex-1 px-2.5 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none">
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>
                  <input type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="px-2.5 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs focus:outline-none" title="Master Deadline" />
                </div>
              </div>

              {/* Multi-Select Assignees */}
              <div>
                <div className="text-[11px] font-bold mb-1.5">Assign Team Members ({selectedAssignees.length} selected):</div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded-xl bg-white border border-[#1f281a]/20">
                  {allPeople.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleAssignee(p.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1 transition ${
                        selectedAssignees.includes(p.id) ? 'bg-[#f1fa9c] border-[#1f281a] font-bold' : 'bg-[#f4f1ea] border-[#1f281a]/20'
                      }`}
                    >
                      {selectedAssignees.includes(p.id) && <Check className="w-3 h-3 text-emerald-700" />} {p.displayName}
                    </button>
                  ))}
                </div>
              </div>

              {/* Per-Person Subtasks & Individual Deadlines */}
              <div className="p-3 rounded-xl bg-white border border-[#1f281a]/20 space-y-2">
                <div className="text-[11px] font-bold">Per-Person Sub-Tasks &amp; Individual Deadlines:</div>
                <div className="flex gap-1.5">
                  <input type="text" value={subTitle} onChange={(e) => setSubTitle(e.target.value)} placeholder="Specific work for this person..." className="flex-1 px-2.5 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/25 rounded-lg text-xs focus:outline-none" />
                  <select value={subAssignee} onChange={(e) => setSubAssignee(e.target.value)} className="px-2 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/25 rounded-lg text-xs">
                    {allPeople.map((p) => <option key={p.id} value={p.id}>{p.displayName}</option>)}
                  </select>
                  <input type="date" value={subDue} onChange={(e) => setSubDue(e.target.value)} className="px-2 py-1.5 bg-[#f4f1ea] border border-[#1f281a]/25 rounded-lg text-xs" />
                  <button type="button" onClick={addSubtask} className="px-3 py-1.5 bg-[#1f281a] text-white rounded-lg text-xs font-semibold">Add</button>
                </div>
                {subtasks.length > 0 && (
                  <div className="space-y-1">
                    {subtasks.map((s, i) => {
                      const person = allPeople.find((p) => p.id === s.assignedTo);
                      return (
                        <div key={i} className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#f4f1ea] text-[11px]">
                          <span><strong>{person?.displayName}:</strong> {s.title} {s.dueDate && `· Due ${s.dueDate}`}</span>
                          <button type="button" onClick={() => setSubtasks((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600"><X className="w-3.5 h-3.5" /></button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="flex-1 py-2 bg-[#f25c3b] hover:bg-[#df4c2c] text-white font-semibold rounded-xl text-xs transition">{saving ? 'Assigning...' : 'Assign Task to Team'}</button>
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-white border border-[#1f281a]/30 rounded-xl text-xs font-semibold">Cancel</button>
              </div>
            </form>
          )}

          {viewMode === 'kanban' ? (
            <div className="grid grid-cols-3 gap-3.5">
              {COLUMNS.map((col) => {
                const colTasks = visibleTasks.filter((t) => t.status === col.id);
                return (
                  <div key={col.id} className="p-3 rounded-2xl bg-[#f4f1ea] border border-[#1f281a]/25 space-y-2.5 min-h-[260px]">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold uppercase tracking-wider">{col.label}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#1f281a]/30 text-[10px] font-bold">{colTasks.length}</span>
                    </div>
                    <div className="space-y-2">
                      {colTasks.map((t) => (
                        <div
                          key={t._id}
                          onClick={(e) => {
                            if (e.target.closest('button, input, label')) return;
                            setActiveTaskId(t._id);
                          }}
                          className="p-3 rounded-xl bg-white border border-[#1f281a]/25 space-y-2 shadow-sm cursor-pointer hover:border-[#1f281a] transition"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${PRIORITY_BADGE[t.priority]}`}>{t.priority}</span>
                            <div className="flex items-center gap-1.5">
                              {t.comments?.length > 0 && <span className="text-[10px] text-[#6c7065] flex items-center gap-0.5"><MessageSquare className="w-3 h-3" /> {t.comments.length}</span>}
                              <button onClick={() => removeTask(t._id)} className="text-[#6c7065] hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                          <div className={`text-xs font-bold ${t.status === 'done' ? 'line-through opacity-60' : ''}`}>{t.title}</div>
                          {t.description && <p className="text-[11px] text-[#6c7065] whitespace-pre-wrap line-clamp-3">{t.description}</p>}
                          {t.subtasks?.length > 0 && (
                            <div className="space-y-1 pt-1">
                              {t.subtasks.map((s) => (
                                <label key={s._id} className="flex items-center gap-1.5 text-[10px] cursor-pointer">
                                  <input type="checkbox" checked={s.done} onChange={() => toggleSubtask(t._id, s._id)} className="accent-[#f25c3b]" />
                                  <span className={s.done ? 'line-through opacity-60' : ''}><strong>{s.assignedTo?.displayName}:</strong> {s.title}</span>
                                </label>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 border-t border-[#1f281a]/10 text-[10px] text-[#6c7065]">
                            <span className="truncate flex items-center gap-1">
                              <User className="w-3 h-3" /> {t.assignees?.length > 1 ? `${t.assignees.length} members` : t.assignedTo?.displayName}
                            </span>
                            <button onClick={() => updateStatus(t._id, col.next)} className="px-2 py-0.5 rounded-md bg-[#f1fa9c] border border-[#1f281a] text-[#181b15] font-semibold flex items-center gap-0.5 hover:opacity-80">
                              {col.nextLabel} <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {visibleTasks.length === 0 ? (
                <p className="text-center text-xs text-[#6c7065] py-6">No tasks yet.</p>
              ) : (
                visibleTasks.map((t) => (
                  <div key={t._id} className="p-3.5 rounded-xl bg-white border border-[#1f281a]/25 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button onClick={() => updateStatus(t._id, t.status === 'todo' ? 'in_progress' : t.status === 'in_progress' ? 'done' : 'todo')} className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border transition ${t.status === 'done' ? 'bg-emerald-100 text-emerald-800 border-emerald-400' : t.status === 'in_progress' ? 'bg-[#f1fa9c] text-[#181b15] border-[#1f281a]' : 'bg-[#f4f1ea] text-[#6c7065] border-[#1f281a]/25'}`}>{t.status.replace('_', ' ')}</button>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border flex items-center gap-1 ${PRIORITY_BADGE[t.priority]}`}><Flag className="w-2.5 h-2.5" /> {t.priority}</span>
                        <span className={`text-sm font-bold ${t.status === 'done' ? 'line-through opacity-60' : ''}`}>{t.title}</span>
                      </div>
                      {t.description && <p className="text-xs text-[#6c7065] whitespace-pre-wrap">{t.description}</p>}
                      {t.subtasks?.length > 0 && (
                        <div className="grid grid-cols-2 gap-1 pt-1">
                          {t.subtasks.map((s) => (
                            <label key={s._id} className="flex items-center gap-1.5 p-1.5 rounded-lg bg-[#f4f1ea] text-[11px] cursor-pointer">
                              <input type="checkbox" checked={s.done} onChange={() => toggleSubtask(t._id, s._id)} className="accent-[#f25c3b]" />
                              <span className={s.done ? 'line-through opacity-60' : ''}><strong>{s.assignedTo?.displayName}:</strong> {s.title} {s.dueDate ? `(${new Date(s.dueDate).toLocaleDateString()})` : ''}</span>
                            </label>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-3 text-[11px] text-[#6c7065] pt-0.5">
                        <span className="flex items-center gap-1"><User className="w-3 h-3" /> Team: <strong>{t.assignees?.length ? t.assignees.map((a) => a.displayName).join(', ') : t.assignedTo?.displayName}</strong></span>
                        {t.dueDate && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(t.dueDate).toLocaleString()}</span>}
                      </div>
                    </div>
                    <button onClick={() => removeTask(t._id)} className="p-1.5 rounded-lg text-[#6c7065] hover:text-rose-600 hover:bg-rose-50 transition"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Task Detail Drawer (Subtasks + Progress Comments) */}
      {activeTask && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4" onClick={() => setActiveTaskId(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-[#fdfcf9] border-2 border-[#1f281a] shadow-2xl overflow-hidden text-[#181b15]" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3.5 bg-[#1f281a] text-[#fdfcf9] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">{activeTask.title}</h3>
                <p className="text-[11px] text-[#c7cbbe]">
                  {activeTask.dueDate ? `Due ${new Date(activeTask.dueDate).toLocaleString()}` : 'No deadline'} · {activeTask.priority.toUpperCase()}
                </p>
              </div>
              <button onClick={() => setActiveTaskId(null)} className="p-1 rounded-lg hover:bg-white/10"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 max-h-[72vh] overflow-y-auto space-y-4">
              {activeTask.description && (
                <div className="p-3 rounded-xl bg-[#f4f1ea] text-xs whitespace-pre-wrap">{activeTask.description}</div>
              )}

              {/* Subtasks / Checklist */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6c7065]">
                  Subtasks ({(activeTask.subtasks || []).filter((s) => s.done).length}/{(activeTask.subtasks || []).length})
                </div>
                {(activeTask.subtasks || []).map((s) => (
                  <div key={s._id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#f4f1ea] text-xs">
                    <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                      <input type="checkbox" checked={s.done} onChange={() => toggleSubtask(activeTask._id, s._id)} className="accent-[#f25c3b]" />
                      <span className={s.done ? 'line-through opacity-60 truncate' : 'truncate'}>
                        <strong>{s.assignedTo?.displayName}:</strong> {s.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await taskAPI.updateTask(activeTask._id, { deleteSubtaskId: s._id });
                        setTasks((prev) => prev.map((t) => (t._id === activeTask._id ? res.data.task : t)));
                      }}
                      className="text-[#6c7065] hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newSubTitle.trim()) return;
                    const res = await taskAPI.updateTask(activeTask._id, { addSubtask: { title: newSubTitle.trim(), assignedTo: user.id } });
                    setTasks((prev) => prev.map((t) => (t._id === activeTask._id ? res.data.task : t)));
                    setNewSubTitle('');
                  }}
                  className="flex gap-1.5"
                >
                  <input value={newSubTitle} onChange={(e) => setNewSubTitle(e.target.value)} placeholder="Add checklist item..." className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#1f281a]/25 text-xs outline-none" />
                  <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#1f281a] text-[#f1fa9c] text-xs font-bold">Add</button>
                </form>
              </div>

              {/* Progress Comments */}
              <div className="space-y-2 pt-2 border-t border-[#1f281a]/15">
                <div className="text-xs font-bold uppercase tracking-wider text-[#6c7065]">
                  Progress Comments ({(activeTask.comments || []).length})
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {(activeTask.comments || []).length === 0 ? (
                    <p className="text-xs text-[#6c7065]">No progress updates yet.</p>
                  ) : (
                    activeTask.comments.map((c) => (
                      <div key={c._id} className="p-2.5 rounded-xl bg-[#f4f1ea] text-xs">
                        <div className="flex items-center justify-between text-[10px] text-[#6c7065] mb-0.5">
                          <strong className="text-[#181b15]">{c.author?.displayName || 'Member'}</strong>
                          <span>{new Date(c.createdAt).toLocaleString()}</span>
                        </div>
                        <div className="whitespace-pre-wrap">{c.text}</div>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newComment.trim()) return;
                    const res = await taskAPI.updateTask(activeTask._id, { addComment: newComment.trim() });
                    setTasks((prev) => prev.map((t) => (t._id === activeTask._id ? res.data.task : t)));
                    setNewComment('');
                  }}
                  className="flex gap-1.5"
                >
                  <input value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Post a progress comment..." className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#1f281a]/25 text-xs outline-none" />
                  <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#f25c3b] text-white text-xs font-bold flex items-center gap-1"><Send className="w-3 h-3" /> Post</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
