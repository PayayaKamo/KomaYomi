import type { Selection } from '../hooks/usePage';
import type { ChapterEntry, Library, VolumeEntry } from '../types';

export function hasReadablePages(chapter: ChapterEntry): boolean {
  return chapter.pages.some((page) => !page.excluded);
}

export function firstReadablePage(library: Library | null): Selection | null {
  for (const volume of library?.volumes ?? []) {
    const chapter = volume.chapters.find(hasReadablePages);
    const page = chapter?.pages.find((item) => !item.excluded);
    if (chapter && page) return { volume: volume.id, chapter: chapter.chapter, pageIndex: page.index };
  }
  return null;
}

/** Keep the same chapter and page when possible, then fall back to the first readable page. */
export function volumeDestination(volume: VolumeEntry, current: Selection): Selection | null {
  const chapter =
    volume.chapters.find((c) => c.chapter === current.chapter && hasReadablePages(c)) ??
    volume.chapters.find(hasReadablePages);
  if (!chapter) return null;
  const matchingPage =
    chapter.chapter === current.chapter
      ? chapter.pages.find((page) => page.index === current.pageIndex && !page.excluded)
      : undefined;
  const page = matchingPage ?? chapter.pages.find((p) => !p.excluded);
  return page ? { volume: volume.id, chapter: chapter.chapter, pageIndex: page.index } : null;
}

/** Follow the configured page order within a volume, skipping excluded pages and empty chapters. */
export function adjacentReadablePage(
  library: Library | null,
  selection: Selection | null,
  delta: number,
): Selection | null {
  if (!library || !selection || !Number.isInteger(delta) || delta === 0) return null;
  const volume = library.volumes.find((v) => v.id === selection.volume);
  if (!volume) return null;
  const start = volume.chapters.findIndex((c) => c.chapter === selection.chapter);
  if (start < 0) return null;

  const direction = Math.sign(delta);
  let remaining = Math.abs(delta);
  // An open page can be excluded by preprocessing. Keep its position as the starting point.
  const current = volume.chapters[start].pages.findIndex((page) => page.index === selection.pageIndex);
  for (let i = start; i >= 0 && i < volume.chapters.length; i += direction) {
    const { chapter, pages } = volume.chapters[i];
    const edge = direction > 0 ? 0 : pages.length - 1;
    const first = i === start && current >= 0 ? current + direction : edge;
    for (let j = first; j >= 0 && j < pages.length; j += direction) {
      if (pages[j].excluded) continue;
      remaining--;
      if (remaining === 0) return { volume: volume.id, chapter, pageIndex: pages[j].index };
    }
  }
  return null;
}
