import React from 'react';
import {
  Edit2,
  Trash2,
  Calendar,
  Star,
  ExternalLink,
  Code2,
  Clock,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Circle,
} from 'lucide-react';
import { formatDate } from '../../utils/dateFormatter';
import {
  getCategoryStyle,
  REVISION_STATUS_CONFIG,
  estimateReadMinutes,
  stripMarkdownForPreview,
} from '../../utils/noteHelpers';

const STATUS_ICONS = {
  TO_STUDY: Circle,
  NEEDS_REVISION: RotateCcw,
  MASTERED: CheckCircle2,
};

const NoteCard = ({ note, onView, onEdit, onDelete, onTogglePin, onTagClick }) => {
  const category = note.category || 'General';
  const catStyle = getCategoryStyle(category);
  const statusKey = note.revisionStatus || 'TO_STUDY';
  const statusStyle = REVISION_STATUS_CONFIG[statusKey] || REVISION_STATUS_CONFIG.TO_STUDY;
  const StatusIcon = STATUS_ICONS[statusKey] || Circle;

  const rawText = note.preview || note.notes || note.content || '';
  const cleanPreview = stripMarkdownForPreview(rawText);
  const hasCode = Boolean(note.hasCodeBlock || rawText.includes('```'));
  const tags = Array.isArray(note.tags) ? note.tags : [];
  const readMins = estimateReadMinutes(note.wordCount, rawText);

  const handleCardKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (onView) onView(note);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onView && onView(note)}
      onKeyDown={handleCardKeyDown}
      className={`glass rounded-3xl p-5 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between group cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
        note.pinned
          ? 'border border-indigo-500/40 dark:border-indigo-400/35 ring-1 ring-indigo-500/10'
          : 'border border-slate-900/10 dark:border-white/10'
      }`}
    >
      <div>
        {/* Top Row: Badges & Action Buttons */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
            >
              {category}
            </span>

            <span
              className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
            >
              <StatusIcon className="w-3 h-3" />
              <span>{statusStyle.label}</span>
            </span>

            {hasCode && (
              <span
                className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-slate-900/8 dark:bg-white/10 text-slate-700 dark:text-slate-300"
                title="Contains code snippet"
              >
                <Code2 className="w-3 h-3" />
              </span>
            )}
          </div>

          <div className="flex items-center space-x-0.5 shrink-0">
            {onTogglePin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin(note);
                }}
                className={`p-1.5 rounded-lg transition-colors ${
                  note.pinned
                    ? 'text-amber-500 bg-amber-500/12 hover:bg-amber-500/20'
                    : 'text-slate-400 hover:text-amber-500 hover:bg-white/50 dark:hover:bg-white/10'
                }`}
                title={note.pinned ? 'Unpin note' : 'Pin note to top'}
              >
                <Star className={`w-3.5 h-3.5 ${note.pinned ? 'fill-current' : ''}`} />
              </button>
            )}

            {note.referenceUrl && (
              <a
                href={note.referenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-1.5 text-indigo-500 dark:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                title="Open reference link"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(note);
                }}
                className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-white/50 dark:hover:bg-white/10 rounded-lg transition-colors"
                title="Edit note"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(note);
                }}
                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                title="Delete note"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Title */}
        <h4 className="mt-3 font-bold text-base text-slate-900 dark:text-slate-50 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors line-clamp-1">
          {note.topic}
        </h4>

        {/* Clean Stripped Preview */}
        <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed whitespace-pre-line">
          {cleanPreview || rawText}
        </p>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {tags.slice(0, 3).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onTagClick) {
                    onTagClick(tag);
                  } else if (onView) {
                    onView(note);
                  }
                }}
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-500/8 dark:bg-indigo-400/12 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/18 transition-colors"
              >
                #{tag}
              </button>
            ))}
            {tags.length > 3 && (
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-900/5 dark:bg-white/5">
                +{tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Metadata & Read Prompt */}
      <div className="mt-4 pt-3 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center space-x-2.5">
          <span className="inline-flex items-center space-x-1">
            <Calendar className="w-3 h-3" />
            <span>{formatDate(note.createdAt || note.created_at)}</span>
          </span>
          <span className="inline-flex items-center space-x-1">
            <Clock className="w-3 h-3" />
            <span>~{readMins} min read</span>
          </span>
        </div>

        <span className="inline-flex items-center space-x-1 font-semibold text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
          {note.revisionCount > 0 && (
            <span className="text-emerald-600 dark:text-emerald-400 mr-1">
              {note.revisionCount}x
            </span>
          )}
          <span>Read note</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>
    </div>
  );
};

export default NoteCard;
