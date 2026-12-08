import React, { useState, useEffect, useRef } from 'react';
import {
  Star,
  X,
  Maximize2,
  Minimize2,
  Heading2,
  Bold,
  Italic,
  Highlighter,
  Code,
  FileCode,
  CheckSquare,
  List,
  Table,
  Quote,
  Sparkles,
} from 'lucide-react';
import Modal from '../common/Modal';
import NoteMarkdownRenderer from './NoteMarkdownRenderer';
import {
  DEFAULT_NOTE_CATEGORIES,
  REVISION_STATUS_OPTIONS,
  NOTE_TEMPLATES,
} from '../../utils/noteHelpers';

const MAX_CONTENT_LENGTH = 50000;
const CUSTOM_CATEGORY_SENTINEL = '__CUSTOM__';

const NoteModal = ({
  isOpen,
  onClose,
  onSave,
  editingNote,
  availableCategories = DEFAULT_NOTE_CATEGORIES,
}) => {
  const [formData, setFormData] = useState({
    topic: '',
    content: '',
    category: 'General',
    customCategory: '',
    revisionStatus: 'TO_STUDY',
    pinned: false,
    referenceUrl: '',
    tags: [],
  });
  const [tagInput, setTagInput] = useState('');
  const [editorTab, setEditorTab] = useState('write');
  const [isExpanded, setIsExpanded] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef(null);

  const mergedCategories = Array.from(
    new Set([...DEFAULT_NOTE_CATEGORIES, ...(availableCategories || [])])
  );

  useEffect(() => {
    if (editingNote) {
      const existingCat = editingNote.category || 'General';
      const isKnownCat = mergedCategories.some(
        (c) => c.toLowerCase() === existingCat.toLowerCase()
      );
      const matchedPreset =
        mergedCategories.find((c) => c.toLowerCase() === existingCat.toLowerCase()) || existingCat;

      setFormData({
        topic: editingNote.topic || '',
        content: editingNote.notes ?? editingNote.content ?? editingNote.preview ?? '',
        category: isKnownCat ? matchedPreset : CUSTOM_CATEGORY_SENTINEL,
        customCategory: isKnownCat ? '' : existingCat,
        revisionStatus: editingNote.revisionStatus || 'TO_STUDY',
        pinned: Boolean(editingNote.pinned),
        referenceUrl: editingNote.referenceUrl || '',
        tags: Array.isArray(editingNote.tags) ? editingNote.tags : [],
      });
    } else {
      setFormData({
        topic: '',
        content: '',
        category: 'DSA',
        customCategory: '',
        revisionStatus: 'TO_STUDY',
        pinned: false,
        referenceUrl: '',
        tags: [],
      });
    }
    setTagInput('');
    setEditorTab('write');
    setErrors({});
    setSaving(false);
  }, [editingNote, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const addTagFromString = (raw) => {
    if (!raw) return;
    const parts = raw
      .split(',')
      .map((t) => t.trim().replace(/^#+/, '').trim())
      .filter(Boolean);

    if (!parts.length) return;

    setFormData((prev) => {
      const next = [...prev.tags];
      for (const part of parts) {
        const truncated = part.slice(0, 40);
        if (
          next.length < 15 &&
          !next.some((existing) => existing.toLowerCase() === truncated.toLowerCase())
        ) {
          next.push(truncated);
        }
      }
      return { ...prev, tags: next };
    });
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim()) {
        addTagFromString(tagInput);
        setTagInput('');
      }
    } else if (e.key === 'Backspace' && !tagInput && formData.tags.length > 0) {
      setFormData((prev) => ({ ...prev, tags: prev.tags.slice(0, -1) }));
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  const handleApplyTemplate = (tpl) => {
    setEditorTab('write');
    setFormData((prev) => {
      const hasExisting = prev.content.trim().length > 0;
      const nextContent = hasExisting
        ? `${prev.content.trimEnd()}\n\n${tpl.content}`
        : tpl.content;
      const nextCategory =
        !editingNote && prev.category !== CUSTOM_CATEGORY_SENTINEL
          ? tpl.suggestedCategory
          : prev.category;
      return {
        ...prev,
        content: nextContent,
        category: nextCategory,
      };
    });
    if (errors.content) {
      setErrors((prev) => ({ ...prev, content: '' }));
    }
  };

  const insertFormatting = (prefix, suffix = '', placeholder = 'text') => {
    setEditorTab('write');
    const el = textareaRef.current;
    if (!el) {
      setFormData((prev) => ({
        ...prev,
        content: `${prev.content}${prefix}${placeholder}${suffix}`,
      }));
      return;
    }

    const start = el.selectionStart ?? formData.content.length;
    const end = el.selectionEnd ?? formData.content.length;
    const selected = formData.content.slice(start, end) || placeholder;
    const nextValue =
      formData.content.slice(0, start) + prefix + selected + suffix + formData.content.slice(end);

    setFormData((prev) => ({ ...prev, content: nextValue }));
    if (errors.content) {
      setErrors((prev) => ({ ...prev, content: '' }));
    }

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    const cleanTopic = formData.topic.trim();
    const cleanContent = formData.content.trim();
    const resolvedCategory =
      formData.category === CUSTOM_CATEGORY_SENTINEL
        ? formData.customCategory.trim()
        : formData.category.trim();
    const cleanUrl = formData.referenceUrl.trim();

    if (!cleanTopic) {
      newErrors.topic = 'Topic is required';
    } else if (cleanTopic.length > 200) {
      newErrors.topic = 'Topic must not exceed 200 characters';
    }

    if (!cleanContent) {
      newErrors.content = 'Note content is required';
    } else if (cleanContent.length > MAX_CONTENT_LENGTH) {
      newErrors.content = `Notes must not exceed ${MAX_CONTENT_LENGTH.toLocaleString()} characters`;
    }

    if (formData.category === CUSTOM_CATEGORY_SENTINEL && !resolvedCategory) {
      newErrors.customCategory = 'Enter a custom category name';
    }

    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      newErrors.referenceUrl = 'Reference URL must start with http:// or https://';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Commit any pending typed tag before saving
    let finalTags = [...formData.tags];
    if (tagInput.trim()) {
      const pendingParts = tagInput
        .split(',')
        .map((t) => t.trim().replace(/^#+/, '').trim())
        .filter(Boolean);
      for (const p of pendingParts) {
        const truncated = p.slice(0, 40);
        if (
          finalTags.length < 15 &&
          !finalTags.some((existing) => existing.toLowerCase() === truncated.toLowerCase())
        ) {
          finalTags.push(truncated);
        }
      }
    }

    setSaving(true);
    try {
      await onSave({
        topic: cleanTopic,
        content: cleanContent,
        notes: cleanContent,
        category: resolvedCategory || 'General',
        revisionStatus: formData.revisionStatus,
        pinned: formData.pinned,
        referenceUrl: cleanUrl || null,
        tags: finalTags,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingNote ? 'Edit Study / Technical Note' : 'Add New Study / Technical Note'}
      maxWidth={isExpanded ? 'max-w-5xl' : 'max-w-3xl'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 1-Click Study Templates & Expand Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center space-x-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>1-Click Templates:</span>
            </span>
            {NOTE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleApplyTemplate(tpl)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 transition-colors"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
            title={isExpanded ? 'Compact editor width' : 'Expand editor width'}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isExpanded ? 'Compact' : 'Expand'}</span>
          </button>
        </div>

        {/* Topic Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">
            Topic / Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="topic"
            placeholder="e.g. LRU Cache — Optimal HashMap + Doubly Linked List, DBMS Unit 3 Normalization"
            value={formData.topic}
            onChange={handleChange}
            className={`w-full px-3.5 py-2 text-sm glass border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all ${
              errors.topic
                ? 'border-rose-400/60 focus:border-rose-500'
                : 'border-slate-900/10 dark:border-white/10 focus:border-indigo-500'
            }`}
          />
          {errors.topic && <p className="text-xs text-rose-500 mt-1">{errors.topic}</p>}
        </div>

        {/* Metadata Grid: Category, Revision Status, Pin Toggle, Reference URL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
              Category
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-3 py-2 text-xs font-semibold glass border border-slate-900/10 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {mergedCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value={CUSTOM_CATEGORY_SENTINEL}>+ Custom Category...</option>
            </select>
            {formData.category === CUSTOM_CATEGORY_SENTINEL && (
              <input
                type="text"
                name="customCategory"
                placeholder="Type category name..."
                value={formData.customCategory}
                onChange={handleChange}
                className="mt-1.5 w-full px-3 py-1.5 text-xs glass border border-slate-900/10 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            )}
            {errors.customCategory && (
              <p className="text-xs text-rose-500 mt-1">{errors.customCategory}</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
              Revision Status
            </label>
            <select
              name="revisionStatus"
              value={formData.revisionStatus}
              onChange={handleChange}
              className="w-full px-3 py-2 text-xs font-semibold glass border border-slate-900/10 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {REVISION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
              Pin Priority
            </label>
            <button
              type="button"
              onClick={() => setFormData((prev) => ({ ...prev, pinned: !prev.pinned }))}
              className={`w-full flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                formData.pinned
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                  : 'glass text-slate-600 dark:text-slate-300 border-slate-900/10 dark:border-white/10'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${formData.pinned ? 'fill-current' : ''}`} />
              <span>{formData.pinned ? 'Pinned to Top' : 'Pin to Top'}</span>
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
              Reference URL (Optional)
            </label>
            <input
              type="url"
              name="referenceUrl"
              placeholder="https://leetcode.com/problems/..."
              value={formData.referenceUrl}
              onChange={handleChange}
              className={`w-full px-3 py-2 text-xs glass border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                errors.referenceUrl
                  ? 'border-rose-400/60'
                  : 'border-slate-900/10 dark:border-white/10'
              }`}
            />
            {errors.referenceUrl && (
              <p className="text-[11px] text-rose-500 mt-1">{errors.referenceUrl}</p>
            )}
          </div>
        </div>

        {/* Tags Pill Input */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
            Tags (Press Enter or Comma to add)
          </label>
          <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 glass border border-slate-900/10 dark:border-white/10 rounded-xl focus-within:ring-2 focus-within:ring-indigo-500/20">
            {formData.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-indigo-500/12 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-rose-500 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={() => {
                if (tagInput.trim()) {
                  addTagFromString(tagInput);
                  setTagInput('');
                }
              }}
              placeholder={
                formData.tags.length === 0
                  ? 'e.g. DP, Graphs, Arrays, Unit-3, Important...'
                  : 'Add tag...'
              }
              className="flex-1 min-w-[140px] py-0.5 text-xs bg-transparent focus:outline-none"
            />
          </div>
        </div>

        {/* Markdown Editor with Toolbar & Write / Preview Tabs */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1.5">
            Notes (Markdown & Code Blocks Supported) <span className="text-rose-500">*</span>
          </label>

          <div
            className={`rounded-2xl overflow-hidden border glass transition-all ${
              errors.content
                ? 'border-rose-400/60'
                : 'border-slate-900/10 dark:border-white/10 focus-within:border-indigo-500'
            }`}
          >
            {/* Editor Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900/[0.03] dark:bg-white/[0.04] border-b border-slate-900/10 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertFormatting('## ', '', 'Section Heading')}
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Heading"
                >
                  <Heading2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('**', '**', 'bold text')}
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Bold"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('*', '*', 'italic')}
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Italic"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('==', '==', 'important exam point')}
                  className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-amber-500/12 hover:bg-amber-500/22 text-amber-700 dark:text-amber-300 text-[11px] font-semibold"
                  title="Exam Highlight"
                >
                  <Highlighter className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Highlight</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('`', '`', 'O(N log N)')}
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Inline Code / Complexity"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertFormatting('\n```java\n', '\n```\n', '// Write your code snippet here')
                  }
                  className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 text-[11px] font-semibold"
                  title="Fenced Code Block"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Code Block</span>
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n- [ ] ', '', 'Revision checklist item')}
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Checklist"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n- ', '', 'Key point')}
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Bullet List"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertFormatting(
                      '\n| Column A | Column B |\n| :--- | :--- |\n| ',
                      ' | Value |\n',
                      'Item'
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Comparison / Complexity Table"
                >
                  <Table className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n> ', '', 'Important formula or note')}
                  className="p-1.5 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
                  title="Callout / Formula Quote"
                >
                  <Quote className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Write / Preview Segmented Toggle */}
              <div className="inline-flex rounded-lg p-0.5 bg-slate-900/5 dark:bg-white/10">
                <button
                  type="button"
                  onClick={() => setEditorTab('write')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    editorTab === 'write'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('preview')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    editorTab === 'preview'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Preview
                </button>
              </div>
            </div>

            {editorTab === 'write' ? (
              <textarea
                ref={textareaRef}
                name="content"
                rows={isExpanded ? 17 : 12}
                placeholder="Write your exam notes, DSA intuition, time/space complexity, and ```java / ```python code blocks here..."
                value={formData.content}
                onChange={handleChange}
                className="w-full px-4 py-3 text-xs sm:text-sm font-mono leading-relaxed bg-transparent focus:outline-none resize-y"
              />
            ) : (
              <div className="min-h-[240px] max-h-[420px] overflow-y-auto px-5 py-4 bg-white/30 dark:bg-slate-900/30">
                {formData.content.trim() ? (
                  <NoteMarkdownRenderer content={formData.content} />
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    Nothing to preview yet — switch to Write or pick a 1-Click Template above.
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-900/[0.02] dark:bg-white/[0.02] border-t border-slate-900/5 dark:border-white/5 text-[11px] text-slate-400">
              <span>Supports Markdown headings, tables, checklists, ==highlights== &amp; ```code```</span>
              <span
                className={
                  formData.content.length > MAX_CONTENT_LENGTH
                    ? 'text-rose-500 font-semibold'
                    : ''
                }
              >
                {formData.content.length.toLocaleString()} / {MAX_CONTENT_LENGTH.toLocaleString()} chars
              </span>
            </div>
          </div>
          {errors.content && <p className="text-xs text-rose-500 mt-1">{errors.content}</p>}
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end space-x-3 pt-3 border-t border-slate-900/10 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 btn-shine hover:bg-indigo-700 disabled:opacity-60 rounded-lg shadow-sm transition-colors"
          >
            {saving ? 'Saving...' : editingNote ? 'Update Note' : 'Save Note'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default NoteModal;
