import axiosClient from './axiosClient';

const buildNotePayload = (data) => ({
  topic: data.topic,
  notes: data.notes ?? data.content,
  category: data.category || 'General',
  tags: Array.isArray(data.tags) ? data.tags : [],
  revisionStatus: data.revisionStatus || 'TO_STUDY',
  pinned: Boolean(data.pinned),
  referenceUrl: data.referenceUrl || null,
});

export const notesApi = {
  // Get notes with search, category, status, tag, pinnedOnly, sort, date filter, pagination
  getAll: async (params = {}) => {
    const res = await axiosClient.get('/notes', { params });
    return res.data; // PageResponse: { items, page, size, totalItems, totalPages }
  },

  // Get preset + user custom categories
  getCategories: async () => {
    const res = await axiosClient.get('/notes/categories');
    return res.data;
  },

  // Get one note with full content
  getById: async (id) => {
    const res = await axiosClient.get(`/notes/${id}`);
    return res.data;
  },

  // Create note
  create: async (data) => {
    const res = await axiosClient.post('/notes', buildNotePayload(data));
    return res.data;
  },

  // Update note
  update: async (id, data) => {
    const res = await axiosClient.put(`/notes/${id}`, buildNotePayload(data));
    return res.data;
  },

  // Quick toggle pin
  togglePin: async (id) => {
    const res = await axiosClient.patch(`/notes/${id}/pin`);
    return res.data;
  },

  // Quick update revision status / increment revision counter
  updateRevision: async (id, payload) => {
    const res = await axiosClient.patch(`/notes/${id}/revision`, payload);
    return res.data;
  },

  // Delete note
  delete: async (id) => {
    const res = await axiosClient.delete(`/notes/${id}`);
    return res.data;
  },
};
