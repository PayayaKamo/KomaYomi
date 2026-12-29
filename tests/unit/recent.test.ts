import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrokenStorage, MemoryStorage } from '../helpers/memoryStorage.ts';
import { parseRecent, readRecent, recentKey, recordVisit, withoutChapter, writeRecent } from '../../src/lib/recent.ts';

const root = '/漫画';
const entry = (volume: string, chapter: string, pageIndex = 0) => ({
  volume,
  chapter,
  pageIndex,
  at: '2026-01-01T00:00:00.000Z',
  view: 'compare' as const,
  overlay: true,
  panelId: 'p2',
});

beforeEach(() => {
  vi.stubGlobal('window', {});
  vi.stubGlobal('localStorage', new MemoryStorage());
});

afterEach(() => vi.unstubAllGlobals());

describe('recent pages', () => {
  it('never treats an unscoped or different library history as the current library', async () => {
    localStorage.setItem('komayomi.recent-pages', JSON.stringify([entry('Vol1', '1')]));
    await writeRecent('other', [entry('Vol2', '1')]);
    expect(await readRecent(root)).toEqual([]);
    expect(await readRecent('other')).toEqual([entry('Vol2', '1')]);
  });

  it('rejects malformed and duplicate rows and caps history at 50', () => {
    const good = entry('Vol1', '1');
    const rows = parseRecent(
      JSON.stringify([
        good,
        { ...good, pageIndex: 9 },
        null,
        { ...good, volume: 3 },
        { ...good, volume: 'bad', pageIndex: -1 },
        { ...good, chapter: 'bad', at: 'oops' },
        ...Array.from({ length: 60 }, (_, i) => entry('Book' + i, '1')),
      ]),
    );
    expect(rows).toHaveLength(50);
    expect(rows[0]).toEqual(good);
    expect(rows[1]).toEqual(entry('Book0', '1'));
  });

  it('ignores invalid view preferences and panel selections in original mode', () => {
    const data = JSON.stringify([
      { ...entry('A', '1'), view: 'oops', panelId: 44, overlay: 1 },
      { ...entry('B', '1'), view: 'original' },
    ]);
    const [a, b] = parseRecent(data);
    expect(a).toMatchObject({ view: 'panels', overlay: false });
    expect(a.panelId).toBeUndefined();
    expect(b.panelId).toBeUndefined();
  });

  it('reads corrupt browser data as empty', async () => {
    localStorage.setItem(recentKey(root), '{oops');
    expect(await readRecent(root)).toEqual([]);
  });

  it('prepends a visit and keeps just the most recent panel in a chapter', async () => {
    const rows = [entry('V', '1'), entry('V', '2')];
    const visit = { volume: 'V', chapter: '2', pageIndex: 7, panelId: 'p3', view: 'compare' as const, overlay: false };
    const updated = recordVisit(rows, visit);
    expect(updated).toHaveLength(2);
    expect(updated[0]).toMatchObject(visit);
    expect(updated[1]).toEqual(rows[0]);
    await writeRecent(root, updated);
    expect(await readRecent(root)).toEqual(updated);
  });

  it('caps pushed history at 50 entries', () => {
    const rows = Array.from({ length: 50 }, (_, i) => entry('Book' + i, '1'));
    const updated = recordVisit(rows, entry('New', '1'));
    expect(updated).toHaveLength(50);
    expect(updated[0].volume).toBe('New');
    expect(updated.some((row) => row.volume === 'Book49')).toBe(false);
  });

  it('removes a single chapter and clears only the current history', async () => {
    const rows = [entry('V', '1'), entry('V', '2'), entry('W', '1')];
    expect(withoutChapter(rows, rows[0])).toEqual(rows.slice(1));
    await writeRecent('other', rows);
    await writeRecent(root, []);
    expect(await readRecent(root)).toEqual([]);
    expect(await readRecent('other')).toEqual(rows);
  });

  it('builds a session list even when browser storage is blocked', async () => {
    vi.stubGlobal('localStorage', new BrokenStorage());
    const next = recordVisit(await readRecent(root), entry('V', '1'));
    expect(next).toHaveLength(1);
    await expect(writeRecent(root, next)).rejects.toThrow();
    expect(await readRecent(root)).toEqual([]);
  });

  it('uses the desktop bridge and propagates unreadable profile errors', async () => {
    const bridge = { readRecent: vi.fn().mockResolvedValue('invalid'), writeRecent: vi.fn() };
    vi.stubGlobal('window', { mangaDesktop: bridge });
    await expect(readRecent(root)).rejects.toThrow();
    expect(bridge.writeRecent).not.toHaveBeenCalled();
    await writeRecent(root, []);
    expect(bridge.writeRecent).toHaveBeenCalledWith(root, '[]');
    expect(localStorage.length).toBe(0);
  });
});
