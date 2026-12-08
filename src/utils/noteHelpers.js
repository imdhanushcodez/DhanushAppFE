export const DEFAULT_NOTE_CATEGORIES = [
  'DSA',
  'Exam Prep',
  'System Design',
  'Core CS',
  'Web / Backend',
  'Interview Prep',
  'General',
];

const CATEGORY_STYLES = {
  dsa: {
    bg: 'bg-emerald-500/12 dark:bg-emerald-400/12',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-500/25',
  },
  'exam prep': {
    bg: 'bg-violet-500/12 dark:bg-violet-400/12',
    text: 'text-violet-700 dark:text-violet-300',
    border: 'border-violet-500/25',
  },
  'system design': {
    bg: 'bg-sky-500/12 dark:bg-sky-400/12',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-500/25',
  },
  'core cs': {
    bg: 'bg-amber-500/12 dark:bg-amber-400/12',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-500/25',
  },
  'web / backend': {
    bg: 'bg-cyan-500/12 dark:bg-cyan-400/12',
    text: 'text-cyan-700 dark:text-cyan-300',
    border: 'border-cyan-500/25',
  },
  'interview prep': {
    bg: 'bg-fuchsia-500/12 dark:bg-fuchsia-400/12',
    text: 'text-fuchsia-700 dark:text-fuchsia-300',
    border: 'border-fuchsia-500/25',
  },
  general: {
    bg: 'bg-indigo-500/10 dark:bg-indigo-400/10',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-500/20',
  },
};

export const getCategoryStyle = (category) => {
  const key = (category || 'general').trim().toLowerCase();
  return CATEGORY_STYLES[key] || CATEGORY_STYLES.general;
};

export const REVISION_STATUS_CONFIG = {
  TO_STUDY: {
    value: 'TO_STUDY',
    label: 'To Study',
    bg: 'bg-blue-500/10 dark:bg-blue-400/10',
    text: 'text-blue-700 dark:text-blue-300',
    border: 'border-blue-500/25',
  },
  NEEDS_REVISION: {
    value: 'NEEDS_REVISION',
    label: 'Needs Revision',
    bg: 'bg-amber-500/12 dark:bg-amber-400/12',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-500/30',
  },
  MASTERED: {
    value: 'MASTERED',
    label: 'Mastered',
    bg: 'bg-emerald-500/12 dark:bg-emerald-400/12',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-500/30',
  },
};

export const REVISION_STATUS_OPTIONS = [
  { value: 'TO_STUDY', label: 'To Study' },
  { value: 'NEEDS_REVISION', label: 'Needs Revision' },
  { value: 'MASTERED', label: 'Mastered' },
];

export const countWords = (text) => {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
};

export const estimateReadMinutes = (wordCount, fallbackText = '') => {
  const words = typeof wordCount === 'number' && wordCount > 0 ? wordCount : countWords(fallbackText);
  return Math.max(1, Math.ceil(words / 200));
};

export const slugifyHeading = (text, index) => {
  const slug = (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48);
  return `note-sec-${index}-${slug || 'section'}`;
};

export const extractHeadings = (markdown) => {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);
  const headings = [];
  let inCodeBlock = false;
  let headingIndex = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (match) {
      const level = match[1].length;
      const rawText = match[2].replace(/[*_`=~]/g, '').trim();
      if (rawText) {
        headings.push({
          id: slugifyHeading(rawText, headingIndex),
          level,
          text: rawText,
        });
        headingIndex += 1;
      }
    }
  }

  return headings;
};

export const stripMarkdownForPreview = (markdown) => {
  if (!markdown) return '';
  return markdown
    .replace(/```[\w+-]*\n?/g, '')
    .replace(/```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*]\s+\[[ xX]\]\s+/gm, '• ')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\|/g, ' ')
    .replace(/==([^=]+)==/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n{2,}/g, '\n')
    .trim();
};

export const getReferenceHostLabel = (url) => {
  if (!url) return 'Reference';
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    if (host.includes('leetcode')) return 'LeetCode';
    if (host.includes('geeksforgeeks')) return 'GFG';
    if (host.includes('codeforces')) return 'Codeforces';
    if (host.includes('hackerrank')) return 'HackerRank';
    if (host.includes('neetcode')) return 'NeetCode';
    if (host.includes('youtube') || host.includes('youtu.be')) return 'YouTube';
    if (host.includes('github')) return 'GitHub';
    return host.split('.')[0].charAt(0).toUpperCase() + host.split('.')[0].slice(1);
  } catch {
    return 'Reference';
  }
};

export const NOTE_TEMPLATES = [
  {
    id: 'dsa',
    label: '+ DSA Problem',
    suggestedCategory: 'DSA',
    content: `## Problem Summary
- **Pattern / Topic:** 
- **Key Constraint:** 

## Intuition & Approach
1. **Brute Force:** 
2. **Optimal Idea:** ==Describe the core invariant or data structure trick==

## Complexity Analysis
| Approach | Time Complexity | Space Complexity | Notes |
| :--- | :--- | :--- | :--- |
| Brute Force | \`O(N^2)\` | \`O(1)\` | |
| Optimal | \`O(N)\` | \`O(N)\` | |

## Solution Code
\`\`\`java
class Solution {
    public int solve(int[] nums) {
        // Write optimal solution here
        return 0;
    }
}
\`\`\`

## Edge Cases & Revision Checklist
- [ ] Empty or single-element input
- [ ] Negative numbers / duplicates / integer overflow
`,
  },
  {
    id: 'exam',
    label: '+ Exam Summary',
    suggestedCategory: 'Exam Prep',
    content: `## Core Concepts & Definitions
- **Main Definition:** 
- **Why it matters:** 

> Important Formula / Theorem: ==Write key formula, law, or invariant here==

## Detailed Notes
### 1. Key Mechanism
- 

### 2. Comparison Table
| Criterion | Concept A | Concept B |
| :--- | :--- | :--- |
| Definition | | |
| Use Case | | |

## Quick Revision Checklist
- [ ] Memorize key definitions & diagram flow
- [ ] Practice past exam / viva questions
`,
  },
  {
    id: 'cs',
    label: '+ Core CS / System Design',
    suggestedCategory: 'System Design',
    content: `## Overview & Goal
- **Problem Solved:** 
- **Core Components:** 

## Architecture & Trade-offs
| Option | Pros | Cons | Best When |
| :--- | :--- | :--- | :--- |
| Approach A | | | |
| Approach B | | | |

> Bottleneck Watchout: ==Watch for race conditions, single points of failure, or tail latency==

## Common Interview / Viva Questions
- [ ] How does it scale under high read/write load?
- [ ] What happens when a node or partition fails?
`,
  },
];
