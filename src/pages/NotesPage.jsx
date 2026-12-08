import React, { useState, useEffect, useMemo, useCallback } from 'react';
import NoteCard from '../components/notes/NoteCard';
import NoteModal from '../components/notes/NoteModal';
import NoteViewModal from '../components/notes/NoteViewModal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import SearchBar from '../components/common/SearchBar';
import SortDropdown from '../components/common/SortDropdown';
import FilterChips from '../components/common/FilterChips';
import { notesApi } from '../api/notesApi';
import {
  DEFAULT_NOTE_CATEGORIES,
  REVISION_STATUS_CONFIG,
  REVISION_STATUS_OPTIONS,
} from '../utils/noteHelpers';
import { FileText, Plus, Loader2, Star, ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_SIZE = 24;

const NotesPage = () => {
  const [notes, setNotes] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_NOTE_CATEGORIES);
  const [loading, setLoading] = useState(false);

  // Filters, sort, pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tagFilter, setTagFilter] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [dateFilter, setDateFilter] = useState('ALL');
  const [sortOption, setSortOption] = useState('newest');
  const [page, setPage] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Modal states
  const [viewingNote, setViewingNote] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, note: null });
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const list = await notesApi.getCategories();
      if (Array.isArray(list) && list.length > 0) {
        setCategories(list);
      }
    } catch (err) {
      console.error('Failed to load note categories', err);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        size: PAGE_SIZE,
      };
      if (searchQuery.trim()) {
        params.q = searchQuery.trim();
      }
      if (categoryFilter !== 'ALL') {
        params.category = categoryFilter;
      }
      if (statusFilter !== 'ALL') {
        params.revisionStatus = statusFilter;
      }
      if (tagFilter.trim()) {
        params.tag = tagFilter.trim();
      }
      if (pinnedOnly) {
        params.pinnedOnly = true;
      }

      if (sortOption === 'oldest') params.sort = 'oldest';
      else if (sortOption === 'topic_asc') params.sort = 'topicAsc';
      else if (sortOption === 'topic_desc') params.sort = 'topicDesc';
      else if (sortOption === 'updated') params.sort = 'updated';
      else if (sortOption === 'needs_revision') params.sort = 'needsRevision';
      else params.sort = 'newest';

      if (dateFilter !== 'ALL') {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        params.addedTo = todayStr;
        if (dateFilter === 'today') {
          params.addedFrom = todayStr;
        } else if (dateFilter === '7days') {
          const d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          params.addedFrom = d.toISOString().split('T')[0];
        } else if (dateFilter === '30days') {
          const d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          params.addedFrom = d.toISOString().split('T')[0];
        }
      }

      const res = await notesApi.getAll(params);
      const items = Array.isArray(res) ? res : res.items || [];
      setNotes(items);
      setTotalItems(typeof res?.totalItems === 'number' ? res.totalItems : items.length);
      setTotalPages(typeof res?.totalPages === 'number' ? res.totalPages : 1);
    } catch (err) {
      console.error('Failed to load notes', err);
      showToast(err.response?.data?.detail || 'Failed to load notes from server.');
    } finally {
      setLoading(false);
    }
  }, [
    searchQuery,
    categoryFilter,
    statusFilter,
    tagFilter,
    pinnedOnly,
    dateFilter,
    sortOption,
    page,
    showToast,
  ]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadData();
    }, 220);
    return () => clearTimeout(timeout);
  }, [loadData]);

  const activeFilters = useMemo(() => {
    const list = [];
    if (categoryFilter !== 'ALL') {
      list.push({ id: 'category', label: 'Category', value: categoryFilter });
    }
    if (statusFilter !== 'ALL') {
      list.push({
        id: 'status',
        label: 'Revision',
        value: REVISION_STATUS_CONFIG[statusFilter]?.label || statusFilter,
      });
    }
    if (tagFilter) {
      list.push({ id: 'tag', label: 'Tag', value: `#${tagFilter}` });
    }
    if (pinnedOnly) {
      list.push({ id: 'pinned', label: 'Pinned', value: 'Pinned Only' });
    }
    if (dateFilter !== 'ALL') {
      const labels = { today: 'Today', '7days': 'Last 7 days', '30days': 'Last 30 days' };
      list.push({ id: 'date', label: 'Date', value: labels[dateFilter] || dateFilter });
    }
    return list;
  }, [categoryFilter, statusFilter, tagFilter, pinnedOnly, dateFilter]);

  const handleRemoveFilter = (id) => {
    setPage(0);
    if (id === 'category') setCategoryFilter('ALL');
    else if (id === 'status') setStatusFilter('ALL');
    else if (id === 'tag') setTagFilter('');
    else if (id === 'pinned') setPinnedOnly(false);
    else if (id === 'date') setDateFilter('ALL');
  };

  const handleClearAllFilters = () => {
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setTagFilter('');
    setPinnedOnly(false);
    setDateFilter('ALL');
    setSearchQuery('');
    setPage(0);
  };

  const summaryCounts = useMemo(() => {
    let pinned = 0;
    let needsRevision = 0;
    let mastered = 0;
    for (const n of notes) {
      if (n.pinned) pinned += 1;
      if (n.revisionStatus === 'NEEDS_REVISION') needsRevision += 1;
      if (n.revisionStatus === 'MASTERED') mastered += 1;
    }
    return { pinned, needsRevision, mastered };
  }, [notes]);

  // Handlers
  const handleViewClick = (note) => {
    setViewingNote(note);
  };

  const handleEditClick = async (note) => {
    if (typeof note.notes === 'string') {
      setEditingNote(note);
      setModalOpen(true);
      return;
    }
    try {
      const full = await notesApi.getById(note.id);
      setEditingNote(full);
    } catch {
      setEditingNote(note);
    }
    setModalOpen(true);
  };

  const handleSaveNote = async (data) => {
    try {
      if (editingNote) {
        await notesApi.update(editingNote.id, data);
        showToast('Note updated successfully');
      } else {
        await notesApi.create(data);
        showToast('New note created successfully');
      }
      setEditingNote(null);
      setModalOpen(false);
      loadCategories();
      loadData();
    } catch (err) {
      console.error('Failed to save note', err);
      const fieldMsg = err.response?.data?.fieldErrors?.[0]?.message;
      showToast(fieldMsg || err.response?.data?.detail || 'Failed to save note.');
      throw err;
    }
  };

  const handleTogglePin = async (note) => {
    try {
      const updated = await notesApi.togglePin(note.id);
      showToast(updated.pinned ? 'Pinned note to top' : 'Unpinned note');
      loadData();
    } catch (err) {
      console.error('Failed to toggle pin', err);
      showToast(err.response?.data?.detail || 'Failed to update pin.');
    }
  };

  const handleNoteUpdatedInReader = (updated) => {
    setViewingNote(updated);
    loadData();
  };

  const handleDeleteClick = (note) => {
    setDeleteConfirm({ isOpen: true, note });
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm.note) return;
    try {
      const deletedId = deleteConfirm.note.id;
      await notesApi.delete(deletedId);
      if (viewingNote?.id === deletedId) {
        setViewingNote(null);
      }
      showToast('Note deleted successfully');
      setDeleteConfirm({ isOpen: false, note: null });
      loadData();
    } catch (err) {
      console.error('Failed to delete note', err);
      showToast(err.response?.data?.detail || 'Failed to delete note.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          {toastMessage}
        </div>
      )}

      {/* Header (Clean Primary CTA — Import & Export Removed) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 dark:bg-indigo-400/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Personal Notes</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Organize exam study guides, DSA problem patterns, and quick revision notes
            </p>
          </div>
        </div>

        <div className="flex items-center">
          <button
            type="button"
            onClick={() => {
              setEditingNote(null);
              setModalOpen(true);
            }}
            className="flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 btn-shine rounded-xl hover:bg-indigo-700 shadow-md shadow-indigo-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Note</span>
          </button>
        </div>
      </div>

      {/* Search & Multi-Filter Bar */}
      <div className="glass p-4 rounded-3xl border border-slate-900/10 dark:border-white/10 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <SearchBar
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setPage(0);
            }}
            placeholder="Search notes by topic, content, category, or #tags..."
          />

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(0);
              }}
              className="pl-3 pr-8 py-2 text-xs font-medium bg-white/40 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Revision Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              className="pl-3 pr-8 py-2 text-xs font-medium bg-white/40 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">Revision: All</option>
              {REVISION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {/* Pinned Only Toggle */}
            <button
              type="button"
              onClick={() => {
                setPinnedOnly((prev) => !prev);
                setPage(0);
              }}
              className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                pinnedOnly
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                  : 'bg-white/40 dark:bg-white/5 text-slate-700 dark:text-slate-200 border-slate-900/10 dark:border-white/10 hover:bg-white/60 dark:hover:bg-white/10'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${pinnedOnly ? 'fill-current text-amber-500' : ''}`} />
              <span>Pinned</span>
            </button>

            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(0);
              }}
              className="pl-3 pr-8 py-2 text-xs font-medium bg-white/40 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 dark:text-slate-200"
            >
              <option value="ALL">All Dates</option>
              <option value="today">Today</option>
              <option value="7days">Last 7 days</option>
              <option value="30days">Last 30 days</option>
            </select>

            {/* Sort Dropdown */}
            <SortDropdown
              value={sortOption}
              onChange={(val) => {
                setSortOption(val);
                setPage(0);
              }}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'needs_revision', label: 'Needs Revision first' },
                { value: 'updated', label: 'Recently updated' },
                { value: 'oldest', label: 'Oldest first' },
                { value: 'topic_asc', label: 'Topic A to Z' },
                { value: 'topic_desc', label: 'Topic Z to A' },
              ]}
            />
          </div>
        </div>

        <FilterChips
          filters={activeFilters}
          onRemove={handleRemoveFilter}
          onClearAll={handleClearAllFilters}
        />

        {/* Quick Study Summary Strip */}
        {notes.length > 0 && (
          <div className="pt-2 border-t border-slate-900/5 dark:border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">
                Showing {notes.length} of {totalItems} note{totalItems === 1 ? '' : 's'}
              </span>
              {summaryCounts.needsRevision > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter(
                      statusFilter === 'NEEDS_REVISION' ? 'ALL' : 'NEEDS_REVISION'
                    );
                    setPage(0);
                  }}
                  className="px-2 py-0.5 rounded-md font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25 hover:bg-amber-500/20 transition-colors"
                >
                  {summaryCounts.needsRevision} Needs Revision
                </button>
              )}
              {summaryCounts.mastered > 0 && (
                <span className="px-2 py-0.5 rounded-md font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                  {summaryCounts.mastered} Mastered
                </span>
              )}
              {summaryCounts.pinned > 0 && (
                <span className="px-2 py-0.5 rounded-md font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                  {summaryCounts.pinned} Pinned
                </span>
              )}
            </div>
            <span className="text-indigo-600 dark:text-indigo-400 font-medium">
              Click any card to open the full Reader Dialog
            </span>
          </div>
        )}
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
          <p className="text-xs">Loading notes...</p>
        </div>
      ) : notes.length === 0 ? (
        <div className="py-16 text-center glass rounded-3xl border border-dashed border-slate-900/10 dark:border-white/10">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200">
            No notes found
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {searchQuery || activeFilters.length > 0
              ? 'Try adjusting your search or clearing active filters.'
              : 'Click "+ Add Note" to create your first exam or DSA study note.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onView={handleViewClick}
                onEdit={handleEditClick}
                onDelete={handleDeleteClick}
                onTogglePin={handleTogglePin}
                onTagClick={(tag) => {
                  setTagFilter(tag);
                  setPage(0);
                }}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between glass px-4 py-3 rounded-2xl border border-slate-900/10 dark:border-white/10 text-xs">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl font-semibold bg-white/50 dark:bg-white/10 disabled:opacity-40 hover:bg-white dark:hover:bg-white/15 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Page {page + 1} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl font-semibold bg-white/50 dark:bg-white/10 disabled:opacity-40 hover:bg-white dark:hover:bg-white/15 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Spacious Reader Dialog */}
      <NoteViewModal
        isOpen={Boolean(viewingNote)}
        onClose={() => setViewingNote(null)}
        noteSummary={viewingNote}
        notesList={notes}
        onSelectNote={setViewingNote}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        onNoteUpdated={handleNoteUpdatedInReader}
        onTagClick={(tag) => {
          setTagFilter(tag);
          setPage(0);
        }}
        showToast={showToast}
      />

      {/* Add / Edit Modal */}
      <NoteModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        editingNote={editingNote}
        availableCategories={categories}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, note: null })}
        onConfirm={handleConfirmDelete}
        title="Delete Note"
        message={
          deleteConfirm.note
            ? `Delete the note "${deleteConfirm.note.topic}"? This cannot be undone.`
            : ''
        }
      />
    </div>
  );
};

export default NotesPage;
