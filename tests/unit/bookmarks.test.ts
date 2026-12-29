import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bookmarkKey,
  bookmarkStorageKey,
  createBookmark,
  rateBookmark,
  readBookmarks,
  resolveBookmark,
  reviewDay,
  writeBookmarks,
} from '../../src/lib/bookmarks.ts';
import type { Library, PageEntry } from '../../src/types.ts';
import { BrokenStorage, MemoryStorage } from '../helpers/memoryStorage.ts';

const selection = { volume: 'Vol1', chapter: 'one', pageIndex: 0 };
const page = createBookmark(selection);
const panel = createBookmark(selection, 'panel-a', 2);

describe('bookmark storage', () => {
  const root = '/library';

  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps labels and progress separate for the same page in different libraries', () => {
    const rated = rateBookmark({ ...panel, label: 'もう一度' }, true, 100);
    expect(readBookmarks(root)).toEqual([]);
    expect(writeBookmarks(root, [rated, page])).toBe(true);
    expect(readBookmarks('/other')).toEqual([]);
    expect(writeBookmarks('/other', [panel])).toBe(true);
    expect(readBookmarks(root)).toEqual([rated, page]);
    expect(writeBookmarks(root, [])).toBe(true);
    expect(readBookmarks('/other')).toEqual([panel]);
  });

  it('does not copy notes or images from a page document into storage', () => {
    const doc = { ...selection, notes: [{ text: 'private note' }], images: ['image data'] };
    writeBookmarks(root, [createBookmark(doc)]);
    expect(JSON.parse(localStorage.getItem(bookmarkStorageKey(root))!)).toEqual([
      { ...selection, panelId: null, panelNo: null, label: '', step: 0, due: 0 },
    ]);
  });

  it('deduplicates by page and stable panel id, keeping the first valid entry', () => {
    const renumbered = { ...panel, panelNo: 5, label: 'new label' };
    const another = createBookmark(selection, 'panel-b', 2);
    expect(bookmarkKey(renumbered)).toBe(bookmarkKey(panel));
    writeBookmarks(root, [renumbered, page, another, panel, page]);
    expect(readBookmarks(root)).toEqual([renumbered, page, another]);
  });

  it('ignores malformed records without discarding valid neighbours', () => {
    const invalid = [
      null,
      'invalid',
      { ...page, volume: '' },
      { ...page, chapter: null },
      { ...page, pageIndex: -1 },
      { ...page, pageIndex: 0.5 },
      { ...page, label: 42 },
      { ...page, step: 6 },
      { ...page, due: -1 },
      { ...page, panelNo: 1 },
      { ...panel, panelId: '' },
      { ...panel, panelNo: 0 },
      { ...panel, panelNo: null },
    ];
    localStorage.setItem(bookmarkStorageKey(root), JSON.stringify([...invalid, page, panel]));
    expect(readBookmarks(root)).toEqual([page, panel]);
  });

  it('treats corrupted JSON and non-list data as empty', () => {
    for (const value of ['{broken', 'null', '{}']) {
      localStorage.setItem(bookmarkStorageKey(root), value);
      expect(readBookmarks(root)).toEqual([]);
    }
  });

  it('returns an empty list and reports failed writes when storage is blocked', () => {
    vi.stubGlobal('localStorage', new BrokenStorage());
    expect(readBookmarks(root)).toEqual([]);
    expect(writeBookmarks(root, [panel])).toBe(false);
  });
});

describe('bookmark review', () => {
  it('increases successful review intervals and caps them at 30 days', () => {
    let mark = panel;
    let today = 100;
    for (const [index, interval] of [1, 3, 7, 14, 30, 30].entries()) {
      mark = rateBookmark(mark, true, today);
      today += interval;
      expect(mark).toEqual({ ...panel, step: Math.min(index + 1, 5), due: today });
    }
  });

  it('keeps early practice from advancing the schedule and resets a missed card immediately', () => {
    const scheduled = { ...page, step: 4, due: 110, label: 'vocabulary' };
    expect(rateBookmark(scheduled, true, 100)).toEqual(scheduled);
    const missed = rateBookmark(scheduled, false, 100);
    expect(missed).toEqual({ ...scheduled, step: 0, due: 100 });
    expect(rateBookmark(missed, true, 100)).toEqual({ ...scheduled, step: 1, due: 101 });
    expect(rateBookmark(scheduled, true, 120).due).toBe(150);
  });

  it('changes the review day at local midnight, including leap days and year boundaries', () => {
    for (const date of [new Date(2024, 1, 29), new Date(2026, 2, 8), new Date(2026, 11, 31)]) {
      const lastMoment = new Date(date);
      lastMoment.setHours(23, 59, 59, 999);
      const midnight = new Date(lastMoment.getTime() + 1);
      expect(reviewDay(lastMoment)).toBe(reviewDay(date));
      expect(reviewDay(midnight)).toBe(reviewDay(date) + 1);
      expect(rateBookmark(page, true, reviewDay(lastMoment)).due).toBe(reviewDay(midnight));
    }
  });
});

function libraryWithPages(pages: PageEntry[]): Library {
  return {
    root: '/library',
    languages: [],
    volumes: [
      {
        id: selection.volume,
        title: 'Volume 1',
        languages: [],
        langDirs: {},
        dirs: [],
        warnings: [],
        chapters: [{ id: 'one', volume: selection.volume, chapter: selection.chapter, pages, warnings: [] }],
      },
    ],
  };
}

describe('bookmark destinations', () => {
  const original = { index: 0, files: {}, filenames: {}, warnings: [], annotated: false };
  const other = { ...original, index: 2 };
  const excluded = { ...original, index: 1, excluded: true };

  it('tracks the saved page through reordering and counts only visible pages', () => {
    const library = libraryWithPages([other, excluded, original]);
    const target = resolveBookmark(library, panel);
    expect(target.page).toBe(original);
    expect(target.pageNumber).toBe(2);
  });

  it('leaves excluded or missing destinations unavailable instead of opening a different page', () => {
    const library = libraryWithPages([other, excluded]);
    expect(resolveBookmark(library, page).page).toBeUndefined();
    expect(resolveBookmark(library, { ...page, pageIndex: 1 }).page).toBeUndefined();
    expect(resolveBookmark(library, { ...page, pageIndex: 2, chapter: 'gone' }).page).toBeUndefined();
    expect(resolveBookmark(library, { ...page, pageIndex: 2, volume: 'gone' }).page).toBeUndefined();
  });
});
