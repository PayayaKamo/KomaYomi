import type { Selection } from '../hooks/usePage';
import type { Library } from '../types';
import type { AppView } from './deepLink';

const LIMIT = 50;
export const recentKey = (root: string) => 'komayomi.recent-pages:' + root;

export type Visit = Selection & { view: AppView; panelId?: string; overlay: boolean };
export type RecentPage = Visit & { at: string };

export function parseRecent(raw: string | null): RecentPage[] {
  if (!raw) return [];
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error('Expected a list of recent pages');
  const entries: RecentPage[] = [];
  for (const item of rows) {
    if (
      !item ||
      typeof item.volume !== 'string' ||
      typeof item.chapter !== 'string' ||
      !Number.isSafeInteger(item.pageIndex) ||
      item.pageIndex < 0 ||
      typeof item.at !== 'string' ||
      !Number.isFinite(Date.parse(item.at))
    )
      continue;
    if (entries.some((row) => row.volume === item.volume && row.chapter === item.chapter)) continue;
    entries.push({
      volume: item.volume,
      chapter: item.chapter,
      pageIndex: item.pageIndex,
      at: item.at,
      view: item.view === 'compare' || item.view === 'original' ? item.view : 'panels',
      panelId: typeof item.panelId === 'string' && item.panelId && item.view !== 'original' ? item.panelId : undefined,
      overlay: item.overlay === true,
    });
    if (entries.length === LIMIT) break;
  }
  return entries;
}

export function withoutChapter(list: RecentPage[], entry: Selection) {
  return list.filter((row) => row.volume !== entry.volume || row.chapter !== entry.chapter);
}

export function recordVisit(list: RecentPage[], visit: Visit): RecentPage[] {
  return [{ ...visit, at: new Date().toISOString() }, ...withoutChapter(list, visit)].slice(0, LIMIT);
}

export function canResume(library: Library | null, entry: Selection) {
  const volume = library?.volumes.find((v) => v.id === entry.volume);
  const chapter = volume?.chapters.find((c) => c.chapter === entry.chapter);
  return !!chapter?.pages.some((page) => page.index === entry.pageIndex && !page.excluded);
}

export async function readRecent(root: string) {
  if (window.mangaDesktop) return parseRecent(await window.mangaDesktop.readRecent(root));
  try {
    return parseRecent(localStorage.getItem(recentKey(root)));
  } catch {
    return [];
  }
}

export async function writeRecent(root: string, list: RecentPage[]) {
  const json = JSON.stringify(list);
  if (window.mangaDesktop) return window.mangaDesktop.writeRecent(root, json);
  localStorage.setItem(recentKey(root), json);
}
