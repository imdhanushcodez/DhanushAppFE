import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  Copy,
  Check,
  Download,
  ExternalLink,
  Star,
  CheckCircle2,
  Clock,
  Calendar,
  ListTree,
  Loader2,
  BookOpen,
} from 'lucide-react';
import NoteMarkdownRenderer from './NoteMarkdownRenderer';
import { notesApi } from '../../api/notesApi';
import { formatDate, formatDateTime } from '../../utils/dateFormatter';
import {
  getCategoryStyle,
  REVISION_STATUS_CONFIG,
  REVISION_STATUS_OPTIONS,
  estimateReadMinutes,
  countWords,
  extractHeadings,
  getReferenceHostLabel,
} from '../../utils/noteHelpers';

const NoteViewModal = ({
  isOpen,
  onClose,
  noteSummary,
  notesList = [],
  onSelectNote,
  onEdit,
  onDelete,
  onNoteUpdated,
  onTagClick,
  showToast,
}) => {
  const [fullNote, setFullNote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState('formatted');
  const [showToc, setShowToc] = useState(true);
  const [copiedNote, setCopiedNote] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const contentScrollRef = useRef(null);

  const currentIndex = useMemo(() => {
    if (!noteSummary || !notesList.length) return -1;
    return notesList.findIndex((item) => item.id === noteSummary.id);
  }, [noteSummary, notesList]);

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < notesList.length - 1;

  // Fetch full note content whenever the selected note ID changes
  useEffect(() => {
    if (!isOpen || !noteSummary?.id) {
      setFullNote(null);
      return;
    }

    let cancelled = false;
    const loadFullNote = async () => {
      // If we already received full notes field, show immediately
      if (typeof noteSummary.notes === 'string') {
        setFullNote(noteSummary);
        return;
      }

      setLoading(true);
      try {
        const res = await notesApi.getById(noteSummary.id);
        if (!cancelled) {
          setFullNote(res);
        }
      } catch (err) {
        console.error('Failed to fetch full note', err);
        if (!cancelled) {
          setFullNote({
            ...noteSummary,
            notes: noteSummary.content || noteSummary.preview || '',
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadFullNote();
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, noteSummary]);

  // Keyboard shortcuts: Escape to close, ArrowLeft / ArrowRight for Prev / Next
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        onClose();
      } else if (!inInput && e.key === 'ArrowLeft' && hasPrev && onSelectNote) {
        e.preventDefault();
        onSelectNote(notesList[currentIndex - 1]);
      } else if (!inInput && e.key === 'ArrowRight' && hasNext && onSelectNote) {
        e.preventDefault();
        onSelectNote(notesList[currentIndex + 1]);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, hasPrev, hasNext, onSelectNote, notesList, currentIndex]);

  const activeNote = fullNote || noteSummary;
  const noteText = activeNote?.notes ?? activeNote?.content ?? activeNote?.preview ?? '';
  const headings = useMemo(() => extractHeadings(noteText), [noteText]);

  if (!isOpen || !activeNote) return null;

  const category = activeNote.category || 'General';
  const catStyle = getCategoryStyle(category);
  const statusKey = activeNote.revisionStatus || 'TO_STUDY';
  const statusStyle = REVISION_STATUS_CONFIG[statusKey] || REVISION_STATUS_CONFIG.TO_STUDY;
  const tags = Array.isArray(activeNote.tags) ? activeNote.tags : [];
  const words = activeNote.wordCount || countWords(noteText);
  const readMins = estimateReadMinutes(words, noteText);
  const revisionCount = activeNote.revisionCount ?? 0;

  const handleTogglePin = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const updated = await notesApi.togglePin(activeNote.id);
      setFullNote(updated);
      if (onNoteUpdated) onNoteUpdated(updated);
      if (showToast) {
        showToast(updated.pinned ? 'Pinned note to top' : 'Unpinned note');
      }
    } catch (err) {
      console.error('Failed to toggle pin', err);
      if (showToast) showToast('Failed to update pin state.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusChange = async (newStatus, incrementRevision = false) => {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const updated = await notesApi.updateRevision(activeNote.id, {
        revisionStatus: newStatus,
        incrementRevision,
      });
      setFullNote(updated);
      if (onNoteUpdated) onNoteUpdated(updated);
      if (showToast) {
        showToast(
          incrementRevision
            ? `Marked revised (${updated.revisionCount}x)`
            : `Status updated to ${REVISION_STATUS_CONFIG[newStatus]?.label || newStatus}`
        );
      }
    } catch (err) {
      console.error('Failed to update revision status', err);
      if (showToast) showToast('Failed to update revision status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCopyFullNote = async () => {
    try {
      await navigator.clipboard.writeText(`# ${activeNote.topic}\n\n${noteText}`);
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 1800);
    } catch {
      if (showToast) showToast('Could not copy to clipboard.');
    }
  };

  const handleDownloadMarkdown = () => {
    const safeName = (activeNote.topic || 'study-note')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    const metaHeader = [
      `# ${activeNote.topic}`,
      `> Category: ${category} | Status: ${statusStyle.label}${
        tags.length ? ` | Tags: ${tags.map((t) => `#${t}`).join(' ')}` : ''
      }`,
      activeNote.referenceUrl ? `> Reference: ${activeNote.referenceUrl}` : null,
      '',
      noteText,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const blob = new Blob([metaHeader], { type: 'text/markdown;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName || 'note'}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const scrollToSection = (headingId) => {
    const el = document.getElementById(headingId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Dialog Surface */}
      <div
        className={`relative z-10 flex flex-col overflow-hidden rounded-[28px] glass-strong transition-all duration-200 animate-in fade-in zoom-in-95 ${
          isFullscreen
            ? 'w-[97vw] max-w-6xl h-[93vh]'
            : 'w-full max-w-4xl max-h-[88vh]'
        }`}
      >
        {/* Sticky Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-900/10 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border shrink-0 ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
            >
              {category}
            </span>
            <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-slate-50 truncate">
              {activeNote.topic}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Revision Status Selector */}
            <select
              value={statusKey}
              disabled={actionBusy}
              onChange={(e) => handleStatusChange(e.target.value, false)}
              aria-label="Revision status"
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border focus:outline-none cursor-pointer ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
            >
              {REVISION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {/* 1-Click Mark Revised Button */}
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => handleStatusChange('MASTERED', true)}
              className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 transition-colors"
              title="Increment revision count and mark Mastered"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark Revised{revisionCount > 0 ? ` (${revisionCount}x)` : ''}</span>
            </button>

            {/* External Reference Link */}
            {activeNote.referenceUrl && (
              <a
                href={activeNote.referenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 transition-colors"
                title={activeNote.referenceUrl}
              >
                <span>{getReferenceHostLabel(activeNote.referenceUrl)}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {/* Pin Toggle */}
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleTogglePin}
              className={`p-2 rounded-xl border transition-colors ${
                activeNote.pinned
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                  : 'bg-slate-900/5 dark:bg-white/5 text-slate-400 hover:text-amber-500 border-transparent'
              }`}
              title={activeNote.pinned ? 'Unpin note' : 'Pin note to top'}
            >
              <Star className={`w-4 h-4 ${activeNote.pinned ? 'fill-current' : ''}`} />
            </button>

            {/* Fullscreen Expand Toggle */}
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className="p-2 rounded-xl bg-slate-900/5 dark:bg-white/5 text-slate-500 dark:text-slate-300 hover:bg-slate-900/10 dark:hover:bg-white/15 transition-colors"
              title={isFullscreen ? 'Exit fullscreen' : 'Expand fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-900/5 dark:bg-white/5 text-slate-500 dark:text-slate-300 hover:bg-slate-900/10 dark:hover:bg-white/15 transition-colors"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Metadata & View Mode Sub-bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-2.5 bg-slate-900/[0.025] dark:bg-white/[0.03] border-b border-slate-900/10 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="inline-flex items-center space-x-1">
              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
              <span>{words.toLocaleString()} words</span>
            </span>
            <span className="inline-flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5" />
              <span>~{readMins} min read</span>
            </span>
            <span className="inline-flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatDate(activeNote.createdAt)}</span>
            </span>
            {activeNote.lastRevisedAt && (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                Last revised {formatDateTime(activeNote.lastRevisedAt)}
              </span>
            )}
            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      if (onTagClick) {
                        onTagClick(tag);
                        onClose();
                      }
                    }}
                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-500/10 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 transition-colors"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {headings.length >= 2 && (
              <button
                type="button"
                onClick={() => setShowToc((prev) => !prev)}
                className={`hidden lg:inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  showToc
                    ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25'
                    : 'bg-transparent text-slate-500 border-slate-900/10 dark:border-white/10'
                }`}
              >
                <ListTree className="w-3.5 h-3.5" />
                <span>Sections ({headings.length})</span>
              </button>
            )}

            <div className="inline-flex rounded-lg p-0.5 bg-slate-900/5 dark:bg-white/10">
              <button
                type="button"
                onClick={() => setViewMode('formatted')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  viewMode === 'formatted'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Formatted
              </button>
              <button
                type="button"
                onClick={() => setViewMode('raw')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  viewMode === 'raw'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Raw
              </button>
            </div>
          </div>
        </div>

        {/* Main Body (Optional Auto Table of Contents + Scrollable Content) */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {headings.length >= 2 && showToc && viewMode === 'formatted' && (
            <aside className="hidden lg:block w-56 shrink-0 overflow-y-auto border-r border-slate-900/10 dark:border-white/10 p-4 bg-slate-900/[0.015] dark:bg-white/[0.015]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                On This Note
              </p>
              <nav className="space-y-1">
                {headings.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => scrollToSection(h.id)}
                    style={{ paddingLeft: `${Math.max(0, h.level - 1) * 10 + 8}px` }}
                    className="w-full text-left py-1.5 pr-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors line-clamp-2"
                  >
                    {h.text}
                  </button>
                ))}
              </nav>
            </aside>
          )}

          <div
            ref={contentScrollRef}
            className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 sm:py-6"
          >
            {loading && !fullNote ? (
              <div className="py-16 flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="w-7 h-7 animate-spin text-indigo-500 mb-2" />
                <p className="text-xs">Loading full note...</p>
              </div>
            ) : viewMode === 'raw' ? (
              <pre className="whitespace-pre-wrap break-words font-mono text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200 p-4 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/10 dark:border-white/10">
                {noteText}
              </pre>
            ) : (
              <NoteMarkdownRenderer content={noteText} />
            )}
          </div>
        </div>

        {/* Sticky Bottom Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-t border-slate-900/10 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.02]">
          {/* Prev / Next Navigation */}
          <div className="flex items-center space-x-2">
            {notesList.length > 1 && currentIndex >= 0 ? (
              <>
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => hasPrev && onSelectNote && onSelectNote(notesList[currentIndex - 1])}
                  className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    hasPrev
                      ? 'bg-white/60 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 border-slate-900/10 dark:border-white/10'
                      : 'opacity-40 cursor-not-allowed bg-slate-900/5 dark:bg-white/5 text-slate-400 border-transparent'
                  }`}
                  title="Previous note (←)"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
                  {currentIndex + 1} of {notesList.length}
                </span>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => hasNext && onSelectNote && onSelectNote(notesList[currentIndex + 1])}
                  className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    hasNext
                      ? 'bg-white/60 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 border-slate-900/10 dark:border-white/10'
                      : 'opacity-40 cursor-not-allowed bg-slate-900/5 dark:bg-white/5 text-slate-400 border-transparent'
                  }`}
                  title="Next note (→)"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <span className="text-xs text-slate-400">
                Press <kbd className="px-1.5 py-0.5 rounded bg-slate-900/5 dark:bg-white/10 font-mono text-[10px]">Esc</kbd> to close
              </span>
            )}
          </div>

          {/* Right Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyFullNote}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 transition-colors"
            >
              {copiedNote ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 transition-colors"
              title="Download this note as Markdown (.md)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .md</span>
            </button>

            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(activeNote);
                }}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 btn-shine hover:bg-indigo-700 transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Note</span>
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(activeNote);
                }}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoteViewModal;
