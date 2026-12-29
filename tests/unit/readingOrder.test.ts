import { describe, expect, it } from 'vitest';
import {
  adjacentReadablePage,
  firstReadablePage,
  hasReadablePages,
  volumeDestination,
} from '../../src/lib/readingOrder.ts';
import { canResume } from '../../src/lib/recent.ts';
import type { ChapterEntry, Library, PageEntry, VolumeEntry } from '../../src/types.ts';

function page(index: number, excluded = false): PageEntry {
  return { index, excluded, files: {}, filenames: {}, warnings: [], annotated: false };
}

function chapter(name: string, pages: PageEntry[]): ChapterEntry {
  return { id: name, volume: 'A', chapter: name, pages, warnings: [] };
}

const volume: VolumeEntry = {
  id: 'A',
  title: 'First volume',
  chapters: [
    chapter('cover', [page(0, true)]),
    chapter('one', [page(3), page(1, true), page(0), page(2, true)]),
    chapter('empty', []),
    chapter('ads', [page(0, true), page(1, true)]),
    chapter('two', [page(0, true), page(2), page(1)]),
  ],
  warnings: [],
  langDirs: {},
  languages: [],
  dirs: [],
};
const library: Library = {
  root: '',
  languages: [],
  volumes: [volume, { ...volume, id: 'B' }],
};
const at = (chapter: string, pageIndex: number) => ({ volume: 'A', chapter, pageIndex });

describe('home and recent pages', () => {
  it('starts on the first readable page, skipping empty volumes and excluded covers', () => {
    expect(firstReadablePage(null)).toBeNull();
    expect(firstReadablePage({ ...library, volumes: [{ ...volume, id: 'Empty', chapters: [] }, volume] })).toEqual(
      at('one', 3),
    );
  });

  it('resumes only existing, readable indices, even when the pages are out of order', () => {
    expect(canResume(library, at('one', 3))).toBe(true);
    for (const page of [at('one', 1), at('one', 10), at('empty', 0), at('gone', 1)]) {
      expect(canResume(library, page)).toBe(false);
    }
  });
});

describe('adjacentReadablePage', () => {
  it('uses the configured order and skips excluded pages even when indices run backwards', () => {
    expect(adjacentReadablePage(library, at('one', 3), 1)).toEqual(at('one', 0));
    expect(adjacentReadablePage(library, at('one', 0), -1)).toEqual(at('one', 3));
  });

  it('crosses any number of empty or excluded chapters in either direction', () => {
    expect(adjacentReadablePage(library, at('one', 0), 1)).toEqual(at('two', 2));
    expect(adjacentReadablePage(library, at('two', 2), -1)).toEqual(at('one', 0));
    expect(adjacentReadablePage(library, at('one', 3), 3)).toEqual(at('two', 1));
  });

  it('can leave a page or chapter that preprocessing just excluded', () => {
    expect(adjacentReadablePage(library, at('one', 1), 1)).toEqual(at('one', 0));
    expect(adjacentReadablePage(library, at('one', 1), -1)).toEqual(at('one', 3));
    expect(adjacentReadablePage(library, at('ads', 0), 1)).toEqual(at('two', 2));
    expect(adjacentReadablePage(library, at('empty', 0), -1)).toEqual(at('one', 0));
  });

  it('stops at volume boundaries and handles missing selections', () => {
    expect(adjacentReadablePage(library, at('one', 3), -1)).toBeNull();
    expect(adjacentReadablePage(library, at('two', 1), 1)).toBeNull();
    expect(adjacentReadablePage(library, at('missing', 1), 1)).toBeNull();
    expect(adjacentReadablePage(library, null, 1)).toBeNull();
    expect(adjacentReadablePage(null, at('one', 3), 1)).toBeNull();
  });
});

describe('breadcrumb destinations', () => {
  it('offers only chapters with a body and refuses an empty volume', () => {
    expect(volume.chapters.filter(hasReadablePages).map((c) => c.chapter)).toEqual(['one', 'two']);
    expect(volumeDestination({ ...volume, chapters: [volume.chapters[0]] }, at('cover', 0))).toBeNull();
  });

  it('keeps a readable page or falls back to the first readable page of the matching chapter', () => {
    const previous = { volume: 'B', chapter: 'two', pageIndex: 1 };
    expect(volumeDestination(volume, previous)).toEqual(at('two', 1));
    expect(volumeDestination(volume, { ...previous, pageIndex: 0 })).toEqual(at('two', 2));
  });

  it('falls back to the first readable chapter when the matching chapter has no body', () => {
    expect(volumeDestination(volume, { volume: 'B', chapter: 'ads', pageIndex: 0 })).toEqual(at('one', 3));
  });
});
