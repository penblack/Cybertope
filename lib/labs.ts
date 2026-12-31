import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdown, type Heading } from '@/lib/markdown';

// CyberTope Research Labs articles live as Markdown files in content/labs/<slug>.md.
// See content/labs/README.md for the format. Files are read at build time,
// so every article page is static.

const DIR = path.join(process.cwd(), 'content', 'labs');

export type Article = {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD, the publish date
  updated?: string;
  author: string;
  tags: string[];
  period?: string; // the stretch of decoy data the article covers, in words
  series?: string; // e.g. 'Weekly field notes'
  techniques: string[]; // field guide behavior ids, see lib/labs-field-guide.ts
  draft: boolean;
  readingMinutes: number;
  html: string;
  headings: Heading[];
};

// Drafts only show on preview and local builds, never on the live site.
const showDrafts = () => process.env.VERCEL_ENV !== 'production' && process.env.SHOW_DRAFTS !== '0';

function parseFrontmatter(src: string): { data: Record<string, string>; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(src.replace(/\r\n/g, '\n'));
  if (!m) return { data: {}, body: src };
  const data: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
  }
  return { data, body: src.slice(m[0].length) };
}

const list = (v?: string) =>
  (v ?? '')
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((t) => t.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);

function load(file: string): Article {
  const slug = file.replace(/\.md$/, '');
  const { data, body } = parseFrontmatter(fs.readFileSync(path.join(DIR, file), 'utf8'));
  if (!data.title || !data.date || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    throw new Error(`content/labs/${file}: needs a title and a date like 2027-01-05`);
  }
  const { html, headings } = renderMarkdown(body);
  const words = body.split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: data.title,
    description: data.description ?? '',
    date: data.date,
    updated: data.updated || undefined,
    author: data.author || 'CyberTope Research Labs',
    tags: list(data.tags),
    period: data.period || undefined,
    series: data.series || undefined,
    techniques: list(data.techniques),
    draft: data.draft === 'true',
    readingMinutes: Math.max(1, Math.round(words / 230)),
    html,
    headings,
  };
}

export function allArticles(): Article[] {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.md') && !f.startsWith('_') && f.toLowerCase() !== 'readme.md')
    .filter((f) => /^[a-z0-9][a-z0-9-]*\.md$/.test(f))
    .map(load)
    .filter((a) => showDrafts() || !a.draft)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
}

export const findArticle = (slug: string) => allArticles().find((a) => a.slug === slug);

export function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
