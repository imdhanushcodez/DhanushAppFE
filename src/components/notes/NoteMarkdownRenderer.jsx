import React, { useState } from 'react';
import { Copy, Check, CheckSquare, Square, ExternalLink } from 'lucide-react';
import { slugifyHeading } from '../../utils/noteHelpers';

const CodeBlock = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback noop if clipboard permission denied
    }
  };

  return (
    <div className="my-3.5 rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-900 dark:bg-slate-950/95 shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800/90 border-b border-slate-700/70">
        <div className="flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-300">
            {language || 'code'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-700/80 hover:bg-slate-600 text-slate-100 transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-300">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-300" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs sm:text-[13px] leading-relaxed font-mono text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const INLINE_TOKEN_REGEX =
  /(`[^`]+`|==[^=]+==|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*\n]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;

const renderInline = (text, keyPrefix = 'in') => {
  if (!text) return null;
  const parts = text.split(INLINE_TOKEN_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}-${idx}`;

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 mx-0.5 rounded-md font-mono text-[0.86em] font-semibold bg-indigo-500/12 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-200 border border-indigo-500/20"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
      return (
        <mark
          key={key}
          className="px-1.5 py-0.5 rounded-md bg-amber-300/45 dark:bg-amber-400/25 text-amber-950 dark:text-amber-100 font-medium"
        >
          {part.slice(2, -2)}
        </mark>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-bold text-slate-900 dark:text-white">
          {renderInline(part.slice(2, -2), key)}
        </strong>
      );
    }

    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <del key={key} className="line-through text-slate-400">
          {renderInline(part.slice(2, -2), key)}
        </del>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic">
          {renderInline(part.slice(1, -1), key)}
        </em>
      );
    }

    const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    if (linkMatch) {
      return (
        <a
          key={key}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          <span>{linkMatch[1]}</span>
          <ExternalLink className="w-3 h-3 inline" />
        </a>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
};

const parseTableCells = (rowLine) => {
  const trimmed = rowLine.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((c) => c.trim());
};

const isTableSeparator = (line) => {
  if (!line || !line.includes('|')) return false;
  const cells = parseTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
};

const NoteMarkdownRenderer = ({ content }) => {
  if (!content) {
    return <p className="text-sm text-slate-400 italic">No content in this note.</p>;
  }

  const lines = content.split(/\r?\n/);
  const blocks = [];
  let i = 0;
  let headingCounter = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Blank line
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced Code Block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing ```
      blocks.push(
        <CodeBlock key={`code-${blocks.length}`} language={language} code={codeLines.join('\n')} />
      );
      continue;
    }

    // Horizontal Rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${blocks.length}`}
          className="my-4 border-slate-900/10 dark:border-white/10"
        />
      );
      i += 1;
      continue;
    }

    // Headings (# to ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawHeading = headingMatch[2].trim();
      const cleanForSlug = rawHeading.replace(/[*_`=~]/g, '').trim();
      const id = slugifyHeading(cleanForSlug, headingCounter);
      headingCounter += 1;

      const headingStyles = {
        1: 'text-xl font-bold text-slate-900 dark:text-slate-50 mt-5 mb-2.5 pb-1.5 border-b border-slate-900/10 dark:border-white/10',
        2: 'text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 mt-5 mb-2',
        3: 'text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-100 mt-4 mb-1.5',
        4: 'text-sm font-semibold text-indigo-700 dark:text-indigo-300 mt-3 mb-1',
      };

      const Tag = `h${level}`;
      blocks.push(
        <Tag key={`h-${blocks.length}`} id={id} className={`scroll-mt-4 ${headingStyles[level]}`}>
          {renderInline(rawHeading, `h-${blocks.length}`)}
        </Tag>
      );
      i += 1;
      continue;
    }

    // Markdown Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableCells(lines[i]);
      i += 2; // skip header + separator
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(parseTableCells(lines[i]));
        i += 1;
      }

      blocks.push(
        <div
          key={`tbl-${blocks.length}`}
          className="my-3.5 overflow-x-auto rounded-2xl border border-slate-900/10 dark:border-white/10 bg-white/50 dark:bg-white/[0.03]"
        >
          <table className="min-w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-900/[0.04] dark:bg-white/[0.06] border-b border-slate-900/10 dark:border-white/10">
              <tr>
                {headers.map((header, hIdx) => (
                  <th
                    key={`th-${hIdx}`}
                    className="px-3.5 py-2.5 font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap"
                  >
                    {renderInline(header, `th-${blocks.length}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
              {rows.map((row, rIdx) => (
                <tr key={`tr-${rIdx}`} className="hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.02]">
                  {headers.map((_, cIdx) => (
                    <td
                      key={`td-${rIdx}-${cIdx}`}
                      className="px-3.5 py-2.5 text-slate-700 dark:text-slate-200 align-top"
                    >
                      {renderInline(row[cIdx] || '', `td-${blocks.length}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Blockquote / Exam Formula Callout
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${blocks.length}`}
          className="my-3 pl-4 pr-3.5 py-2.5 border-l-4 border-amber-500 bg-amber-500/10 dark:bg-amber-400/10 rounded-r-xl text-sm text-slate-800 dark:text-slate-100 space-y-1"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={`ql-${qIdx}`} className="leading-relaxed">
              {renderInline(ql, `q-${blocks.length}-${qIdx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered List / Task Checklist
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*]\s+/, '');
        const checkMatch = /^\[([ xX])\]\s+(.*)$/.exec(itemText);
        if (checkMatch) {
          items.push({
            isTask: true,
            checked: checkMatch[1].toLowerCase() === 'x',
            text: checkMatch[2],
          });
        } else {
          items.push({ isTask: false, text: itemText });
        }
        i += 1;
      }

      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-2.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
          {items.map((item, idx) =>
            item.isTask ? (
              <li key={`li-${idx}`} className="flex items-start space-x-2.5 leading-relaxed">
                {item.checked ? (
                  <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                )}
                <span className={item.checked ? 'text-slate-500 dark:text-slate-400' : ''}>
                  {renderInline(item.text, `task-${blocks.length}-${idx}`)}
                </span>
              </li>
            ) : (
              <li key={`li-${idx}`} className="flex items-start space-x-2.5 leading-relaxed">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-2" />
                <span>{renderInline(item.text, `ul-${blocks.length}-${idx}`)}</span>
              </li>
            )
          )}
        </ul>
      );
      continue;
    }

    // Ordered List
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const match = /^(\d+)\.\s+(.*)$/.exec(lines[i].trim());
        items.push({ num: match[1], text: match[2] });
        i += 1;
      }

      blocks.push(
        <ol key={`ol-${blocks.length}`} className="my-2.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
          {items.map((item, idx) => (
            <li key={`oli-${idx}`} className="flex items-start space-x-2.5 leading-relaxed">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400 shrink-0 min-w-[1.25rem]">
                {item.num}.
              </span>
              <span>{renderInline(item.text, `ol-${blocks.length}-${idx}`)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Standard Paragraph (collect consecutive non-special lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${blocks.length}`}
        className="my-2.5 text-sm sm:text-[15px] leading-7 text-slate-700 dark:text-slate-200 whitespace-pre-line"
      >
        {renderInline(paraLines.join('\n'), `p-${blocks.length}`)}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
};

export default NoteMarkdownRenderer;
