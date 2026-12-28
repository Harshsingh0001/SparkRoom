import axios from 'axios';

export const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050';

const api = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('telechat_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (identifier, password) => api.post('/auth/login', { identifier, password }).then((r) => r.data),
  verify2FA: (userId, code) => api.post('/auth/login/verify-2fa', { userId, code }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  toggle2FA: () => api.post('/auth/2fa/toggle').then((r) => r.data),
  getSessions: () => api.get('/auth/sessions').then((r) => r.data),
  revokeSession: (id) => api.delete(`/auth/sessions/${id}`).then((r) => r.data),
  requestRecovery: (contact) => api.post('/auth/recover/request', { contact }).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/recover/reset', payload).then((r) => r.data),
};

export const userAPI = {
  search: (q, method = 'all') => api.get('/users/search', { params: { q, method } }).then((r) => r.data),
  getFriends: () => api.get('/users/friends').then((r) => r.data),
  getRequests: () => api.get('/users/friends/requests').then((r) => r.data),
  sendRequest: (targetUserId, method) => api.post('/users/friends/request', { targetUserId, method }).then((r) => r.data),
  respondRequest: (requestId, action) => api.post(`/users/friends/requests/${requestId}/respond`, { action }).then((r) => r.data),
  getBlocked: () => api.get('/users/blocked').then((r) => r.data),
  blockUser: (userId) => api.post(`/users/block/${userId}`).then((r) => r.data),
  unblockUser: (userId) => api.post(`/users/unblock/${userId}`).then((r) => r.data),
  toggleChatPreference: (chatId, action) => api.post(`/users/chats/${chatId}/preference`, { action }).then((r) => r.data),
  updatePrivacy: (payload) => api.patch('/users/privacy', payload).then((r) => r.data),
};

export const chatAPI = {
  getChats: () => api.get('/chats').then((r) => r.data),
  searchMessages: (q) => api.get('/chats/search', { params: { q } }).then((r) => r.data),
  deleteChat: (chatId) => api.delete(`/chats/${chatId}`).then((r) => r.data),
  openMyNotes: () => api.post('/chats/notes').then((r) => r.data),
  openDirectChat: (participantId) => api.post('/chats/direct', { participantId }).then((r) => r.data),
  createGroup: (name, participantIds, isChannel = false, description = '', channelCategory = 'general') =>
    api.post('/chats/group', { name, participantIds, isChannel, description, channelCategory }).then((r) => r.data),
  setChannelCategory: (chatId, channelCategory) =>
    api.patch(`/chats/${chatId}/category`, { channelCategory }).then((r) => r.data),
  joinByInvite: (inviteCode) => api.post(`/chats/join/${inviteCode}`).then((r) => r.data),
  removeMember: (chatId, userId) => api.post(`/chats/${chatId}/members/remove`, { userId }).then((r) => r.data),
  toggleAdmin: (chatId, userId) => api.post(`/chats/${chatId}/admins/toggle`, { userId }).then((r) => r.data),
  leaveGroup: (chatId) => api.post(`/chats/${chatId}/leave`).then((r) => r.data),
  toggleE2EE: (chatId) => api.post(`/chats/${chatId}/e2ee`).then((r) => r.data),
  setDisappearing: (chatId, seconds) => api.post(`/chats/${chatId}/disappearing`, { seconds }).then((r) => r.data),
  flushSeenDisappearing: (chatId) => api.post(`/chats/${chatId}/disappearing/flush-seen`).then((r) => r.data),
  getMessages: (chatId) => api.get(`/chats/${chatId}/messages`).then((r) => r.data),
  sendMessage: (chatId, text, replyTo = null, attachments = [], extra = {}) =>
    api.post(`/chats/${chatId}/messages`, { text, replyTo, attachments, ...extra }).then((r) => r.data),
  getThread: (chatId, parentMessageId) => api.get(`/chats/${chatId}/threads/${parentMessageId}`).then((r) => r.data),
  votePoll: (chatId, messageId, optionIndex) => api.post(`/chats/${chatId}/messages/${messageId}/vote`, { optionIndex }).then((r) => r.data),
  playMove: (chatId, messageId, cellIndex) => api.post(`/chats/${chatId}/messages/${messageId}/move`, { cellIndex }).then((r) => r.data),
  partyGameAction: (chatId, messageId, action, payload = {}) =>
    api.post(`/chats/${chatId}/messages/${messageId}/party-action`, { action, ...payload }).then((r) => r.data),
  getScheduled: (chatId) => api.get(`/chats/${chatId}/scheduled`).then((r) => r.data),
  scheduleMessage: (chatId, text, sendAt) => api.post(`/chats/${chatId}/scheduled`, { text, sendAt }).then((r) => r.data),
  deleteScheduled: (chatId, id) => api.delete(`/chats/${chatId}/scheduled/${id}`).then((r) => r.data),
  generateWebhook: (chatId, regenerate = false) => api.post(`/chats/${chatId}/webhook/generate`, { regenerate }).then((r) => r.data),
  startStandup: (chatId, title) => api.post(`/chats/${chatId}/standup`, { title }).then((r) => r.data),
  submitStandup: (chatId, messageId, payload) => api.post(`/chats/${chatId}/messages/${messageId}/standup`, payload).then((r) => r.data),
  exportChat: (chatId) => api.get(`/chats/${chatId}/export`).then((r) => r.data),
  forwardMessage: (chatId, messageId, targetChatIds) => api.post(`/chats/${chatId}/forward`, { messageId, targetChatIds }).then((r) => r.data),
  editMessage: (chatId, messageId, text) => api.patch(`/chats/${chatId}/messages/${messageId}`, { text }).then((r) => r.data),
  deleteMessage: (chatId, messageId) => api.delete(`/chats/${chatId}/messages/${messageId}`).then((r) => r.data),
  reactMessage: (chatId, messageId, emoji) => api.post(`/chats/${chatId}/messages/${messageId}/react`, { emoji }).then((r) => r.data),
  toggleSaveMessage: (chatId, messageId) => api.post(`/chats/${chatId}/messages/${messageId}/save`).then((r) => r.data),
  pinMessage: (chatId, messageId) => api.post(`/chats/${chatId}/pin`, { messageId }).then((r) => r.data),
  uploadFile: (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (ev) => {
          if (onProgress && ev.total) {
            onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
          }
        },
      })
      .then((r) => r.data);
  },
};

export const storyAPI = {
  getStories: () => api.get('/stories').then((r) => r.data),
  createStory: (payload) => api.post('/stories', payload).then((r) => r.data),
  viewStory: (id) => api.post(`/stories/${id}/view`).then((r) => r.data),
};

export const callAPI = {
  getCalls: () => api.get('/calls').then((r) => r.data),
  logCall: (calleeId, isVideo, status) => api.post('/calls', { calleeId, isVideo, status }).then((r) => r.data),
};

export const taskAPI = {
  getTasks: () => api.get('/tasks').then((r) => r.data),
  createTask: (payload) => api.post('/tasks', payload).then((r) => r.data),
  updateTask: (taskId, payload) => api.patch(`/tasks/${taskId}`, payload).then((r) => r.data),
  deleteTask: (taskId) => api.delete(`/tasks/${taskId}`).then((r) => r.data),
};

export const eventAPI = {
  getEvents: () => api.get('/events').then((r) => r.data),
  createEvent: (payload) => api.post('/events', payload).then((r) => r.data),
  deleteEvent: (id) => api.delete(`/events/${id}`).then((r) => r.data),
};

export default api;
