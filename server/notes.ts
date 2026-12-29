import fs from 'node:fs';
import path from 'node:path';
import { readPageDoc } from './storage.ts';
import { applyGroupOrder, sortReadingOrder } from '../shared/panelOrder.ts';
import { AppError } from './errors.ts';
import { t } from './messages/index.ts';
import type { NoteSource, PageDoc } from '../shared/types.ts';
import { markdownExcerpt } from '../shared/markdown.ts';
import type { NoteHit, NotesFilter, NotesIndex, VocabularyExport } from '../shared/notes.ts';

export type { NoteHit, NotesFilter, NotesIndex } from '../shared/notes.ts';

function domainOf(source?: NoteSource): string {
  if (source?.url) {
    try {
      return new URL(source.url).hostname.replace(/^www\./, '');
    } catch {
      return source.url.slice(0, 24);
    }
  }
  return source?.text?.slice(0, 24) ?? '';
}

const pageDir = (dataRoot: string) => path.join(dataRoot, 'pages');

function listDirSafe(dir: string): string[] {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
  } catch {
    return [];
  }
}

/**
 * Full-text index over every page document.
 * Small local library (hundreds of pages) → a straight scan is fast enough
 * and avoids maintaining a second copy of the data.
 */
export function collectNotes(dataRoot: string, filter: NotesFilter = {}): NotesIndex {
  const index = scanNotes(dataRoot, filter);
  const limit = Math.min(2000, Math.max(1, filter.limit ?? 500));
  return { ...index, notes: index.notes.slice(0, limit) };
}

/** The display limit must not truncate export rows, counts or filter choices. */
function scanNotes(dataRoot: string, filter: NotesFilter): NotesIndex {
  const q = (filter.q ?? '').trim().toLowerCase();
  const tag = (filter.tag ?? '').trim();
  const notes: NoteHit[] = [];
  const chapterCounts = new Map<string, { volume: string; chapter: string; count: number }>();
  const tagCounts = new Map<string, number>();
  const sourceCounts = new Map<string, number>();
  let pageCount = 0;
  let vocabularyCount = 0;
  const warnings: string[] = [];

  for (const volume of listDirSafe(pageDir(dataRoot))) {
    if (filter.volume && volume !== filter.volume) continue;
    for (const chapter of listDirSafe(path.join(pageDir(dataRoot), volume))) {
      if (filter.chapter && chapter !== filter.chapter) continue;
      const files = fs.readdirSync(path.join(pageDir(dataRoot), volume, chapter)).filter((f) => /^\d+\.json$/.test(f));
      for (const file of files) {
        const pageIndex = Number(file.replace(/\.json$/, ''));
        if (filter.pageIndex != null && pageIndex !== filter.pageIndex) continue;
        let doc: PageDoc | null;
        try {
          doc = readPageDoc(dataRoot, volume, chapter, pageIndex);
        } catch (err) {
          // A single damaged page must not take down the whole notes index.
          if (err instanceof AppError && err.code === 'ERR_PAGE_CORRUPT') {
            warnings.push(t('WARN_PAGE_JSON_INVALID', { path: `pages/${volume}/${chapter}/${file}` }));
            continue;
          }
          throw err;
        }
        if (!doc || !doc.notes.length) continue;
        const beforePage = notes.length;
        const order = applyGroupOrder(
          sortReadingOrder(doc.panels, doc.readingDirection, (p) => p.rect),
          doc.groups,
        );
        for (const note of doc.notes) {
          if (filter.vocabularyOnly && note.type !== 'vocab') continue;
          const domain = domainOf(note.source);
          if (tag && !note.tags.includes(tag)) continue;
          if (filter.source && domain !== filter.source) continue;
          if (q) {
            const haystack =
              `${note.text}\n${note.tags.join(' ')}\n${note.source?.title ?? ''}\n${note.source?.url ?? ''}\n${note.source?.text ?? ''}`.toLowerCase();
            if (!haystack.includes(q)) continue;
          }
          if (note.type === 'vocab') vocabularyCount++;
          const panelNo = note.panelId ? order.findIndex((p) => p.id === note.panelId) + 1 : 0;
          const hit: NoteHit = {
            volume,
            chapter,
            pageIndex,
            id: note.id,
            scope: note.scope,
            panelId: note.scope === 'panel' ? (note.panelId ?? null) : null,
            panelNo: panelNo > 0 ? panelNo : null,
            type: note.type,
            text: note.text,
            excerpt: markdownExcerpt(note.text, 140),
            tags: note.tags,
            source: note.source,
            domain,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
          };
          notes.push(hit);
          for (const t of note.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
          if (domain) sourceCounts.set(domain, (sourceCounts.get(domain) ?? 0) + 1);
          const key = `${volume}/${chapter}`;
          const entry = chapterCounts.get(key) ?? { volume, chapter, count: 0 };
          entry.count++;
          chapterCounts.set(key, entry);
        }
        if (notes.length > beforePage) pageCount++;
      }
    }
  }

  // Reading order is more useful for the overview than "recently edited".
  notes.sort(
    (a, b) =>
      a.volume.localeCompare(b.volume, 'zh-Hans-CN') ||
      a.chapter.localeCompare(b.chapter, 'zh-Hans-CN', { numeric: true }) ||
      a.pageIndex - b.pageIndex ||
      (a.panelNo ?? 0) - (b.panelNo ?? 0),
  );

  return {
    total: notes.length,
    vocabularyCount,
    notes,
    chapters: [...chapterCounts.values()],
    tags: [...tagCounts.entries()].map(([t, count]) => ({ tag: t, count })).sort((a, b) => b.count - a.count),
    sources: [...sourceCounts.entries()]
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count),
    pages: pageCount,
    warnings,
  };
}

/** Quote every field, including metadata, and keep spreadsheet formulas inert. */
function csvField(value: string): string {
  const text = /^[\s\p{Cc}]*[=+@＝＋＠－-]/u.test(value) ? `'${value}` : value;
  return `"${text.replaceAll('"', '""')}"`;
}

export function exportVocabulary(dataRoot: string, filter: NotesFilter = {}): VocabularyExport {
  const { notes, warnings } = scanNotes(dataRoot, { ...filter, vocabularyOnly: true });
  const rows = [t('EXPORT_VOCABULARY_HEADER')];
  for (const note of notes) {
    const [term, ...definition] = note.text.trim().split(/\r\n?|\n/);
    rows.push(
      [
        term,
        definition.join('\r\n'),
        note.tags.join(', '),
        note.volume,
        note.chapter,
        String(note.pageIndex + 1),
        note.panelNo === null ? '' : String(note.panelNo),
        note.source?.title ?? '',
        note.source?.url ?? '',
        note.source?.text ?? '',
      ]
        .map(csvField)
        .join(','),
    );
  }
  // The BOM lets spreadsheet apps detect Japanese and Chinese without an import wizard.
  return { csv: `\uFEFF${rows.join('\r\n')}\r\n`, count: notes.length, warnings };
}
