import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../src/api';
import { usePage, type Selection } from '../../src/hooks/usePage';
import { useOutbox } from '../../src/hooks/useOutbox';
import { clearOutbox, enqueueOutbox, listOutbox } from '../../src/lib/outbox';
import { PageSaves } from '../../src/lib/pageSaves';
import type { DetectResult, PageDoc } from '../../src/types';
import { MemoryStorage } from '../helpers/memoryStorage';

vi.mock('../../src/api', () => ({
  api: { savePage: vi.fn(), saveLangOrder: vi.fn(), page: vi.fn(), detect: vi.fn() },
}));
vi.mock('../../src/i18n', () => ({ t: (key: string) => key, useI18n: () => ({ locale: 'en' }) }));

function page(pageIndex: number, editCount = 1): PageDoc {
  return {
    schemaVersion: 2,
    volume: 'V',
    chapter: 'C',
    pageIndex,
    editCount,
    readingDirection: 'rtl',
    panels: [],
    notes: [],
    offsets: {},
    panelOffsets: {},
    alignMode: 'page',
    updatedAt: '',
  };
}

const write = vi.mocked(api.savePage);
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('localStorage', new MemoryStorage());
  write.mockReset().mockImplementation(async (doc) => ({ doc }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('page saves', () => {
  it('flushes the old page on navigation and waits for both pages, even after the timer fired', async () => {
    const update = vi.fn();
    const saves = new PageSaves('auto', update);
    const slow = Promise.withResolvers<{ doc: PageDoc }>();
    write.mockReturnValueOnce(slow.promise);
    saves.schedule(page(0));
    saves.leave();
    saves.schedule(page(1), 'detect');
    await vi.advanceTimersByTimeAsync(700);
    expect(write.mock.calls).toEqual([
      [page(0), 'auto'],
      [page(1), 'detect'],
    ]);
    const finished = vi.fn();
    const flush = saves.flush().then(finished);
    await vi.advanceTimersByTimeAsync(1);
    expect(finished).not.toHaveBeenCalled();
    expect(saves.waitFor(page(0))).toBeDefined();
    slow.resolve({ doc: page(0) });
    await flush;
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ saved: page(1), dirty: false }));
    expect(saves.waitFor(page(0))).toBeUndefined();
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('queues a late failure without replacing edits or reporting an error on the new page', async () => {
    const update = vi.fn();
    const saves = new PageSaves('auto', update);
    write.mockRejectedValueOnce(new Error('offline'));
    saves.schedule(page(0));
    saves.leave();
    update.mockClear();
    saves.schedule(page(1));
    await saves.waitFor(page(0));
    expect(listOutbox()).toMatchObject([{ doc: page(0) }]);
    expect(update).not.toHaveBeenCalled();
    expect(saves.pending?.doc).toEqual(page(1));
    await saves.flush();
    expect(write).toHaveBeenLastCalledWith(page(1), 'auto');
  });

  it('serializes writes within a page and keeps the latest revision after an earlier failure', async () => {
    const saves = new PageSaves('auto', vi.fn());
    const slow = Promise.withResolvers<{ doc: PageDoc }>();
    write.mockReturnValueOnce(slow.promise);
    saves.schedule(page(0));
    await vi.advanceTimersByTimeAsync(700);
    saves.schedule(page(0, 2));
    await vi.advanceTimersByTimeAsync(700);
    expect(write).toHaveBeenCalledTimes(1);
    slow.reject(new Error('offline'));
    await saves.flush();
    expect(write).toHaveBeenLastCalledWith(page(0, 2), 'auto');
    expect(saves.pending).toBeNull();
    expect(listOutbox()).toEqual([]);
  });

  it('reports a failed autosave before replacing the working copy and succeeds after retry', async () => {
    const saves = new PageSaves('auto', vi.fn());
    write.mockRejectedValueOnce(new Error('offline'));
    saves.schedule(page(0));
    expect(await saves.flush()).toBe(false);
    expect(saves.pending?.doc).toEqual(page(0));
    expect(await saves.flush()).toBe(true);
    expect(saves.pending).toBeNull();
    expect(listOutbox()).toEqual([]);
  });

  it('keeps detected panels pending when switching to confirm, including on flush and unload', async () => {
    const saves = new PageSaves('auto', vi.fn());
    saves.schedule(page(0), 'detect');
    saves.setMode('confirm');
    await vi.advanceTimersByTimeAsync(701);
    await saves.flush();
    expect(saves.autosave).toBeNull();
    expect(write).not.toHaveBeenCalled();
    expect(await saves.commit(page(0))).toBe(true);
    expect(write).toHaveBeenCalledExactlyOnceWith(page(0), 'manual');
    saves.schedule(page(1), 'detect');
    saves.leave();
    await vi.advanceTimersByTimeAsync(701);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('refuses navigation after a failed commit or edits made during a commit', async () => {
    const saves = new PageSaves('confirm', vi.fn());
    write.mockRejectedValueOnce(new Error('offline'));
    saves.schedule(page(0));
    expect(await saves.commit(page(0))).toBe(false);
    expect(saves.pending?.doc).toEqual(page(0));
    const retry = saves.commit(page(0));
    saves.schedule(page(0, 2));
    expect(await retry).toBe(false);
    expect(saves.pending?.doc).toEqual(page(0, 2));
    saves.setMode('auto');
    await vi.advanceTimersByTimeAsync(700);
    expect(write).toHaveBeenLastCalledWith(page(0, 2), 'auto');
  });

  it('commits a confirm-mode draft before a history snapshot, but can copy only the saved version', async () => {
    const saves = new PageSaves('confirm', vi.fn());
    const replay = vi.fn(async () => {});
    saves.schedule(page(0, 2));
    expect(await saves.flushForProject('copy', replay)).toBe(true);
    expect(write).not.toHaveBeenCalled();
    expect(saves.pending?.doc).toEqual(page(0, 2));

    write.mockRejectedValueOnce(new Error('offline'));
    expect(await saves.flushForProject('save', replay)).toBe(false);
    expect(saves.pending?.doc).toEqual(page(0, 2));
    const slow = Promise.withResolvers<{ doc: PageDoc }>();
    write.mockReturnValueOnce(slow.promise);
    const snapshot = vi.fn();
    const restore = saves.flushForProject('save', replay).then((ready) => ready && snapshot());
    await vi.advanceTimersByTimeAsync(1);
    expect(write).toHaveBeenLastCalledWith(page(0, 2), 'manual');
    expect(snapshot).not.toHaveBeenCalled();
    slow.resolve({ doc: page(0, 2) });
    await restore;
    expect(snapshot).toHaveBeenCalledTimes(1);
    expect(listOutbox()).toEqual([]);
  });
});

describe('project actions with the offline queue', () => {
  let saves: PageSaves;
  let outbox: ReturnType<typeof useOutbox>;
  let root: ReturnType<typeof createRoot>;

  beforeEach(async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal(
      'window',
      Object.assign(new EventTarget(), { HTMLIFrameElement: class {}, setInterval, clearInterval }),
    );
    const ownerDocument = new EventTarget();
    root = createRoot(Object.assign(new EventTarget(), { nodeType: 1, tagName: 'DIV', ownerDocument }) as Element);
    saves = new PageSaves('auto', vi.fn());
    function Reader() {
      outbox = useOutbox(saves.replayPage);
      return null;
    }
    await act(async () => root.render(createElement(Reader)));
  });

  afterEach(() => act(() => root.unmount()));

  it('keeps the original project selected until an earlier page has synced', async () => {
    await act(async () => {
      write.mockRejectedValue(new Error('offline'));
      saves.schedule(page(0));
      saves.leave();
      await saves.waitFor(page(0));
      expect(saves.waitFor(page(0))).toBeUndefined();
      expect(listOutbox()).toMatchObject([{ doc: page(0) }]);
      for (const action of ['save', 'copy', 'switch'] as const) {
        expect(await saves.flushForProject(action, outbox.replay)).toBe(false);
      }
      write.mockResolvedValue({ doc: page(0) });
      expect(await saves.flushForProject('switch', outbox.replay)).toBe(true);
      expect(listOutbox()).toEqual([]);
      // A different project now owns the same volume/chapter/page key.
      write.mockClear();
      await vi.advanceTimersByTimeAsync(30_000);
      expect(write).not.toHaveBeenCalled();
    });
  });

  it('joins a running replay even when another tab has already cleared storage', async () => {
    await act(async () => {
      const slow = Promise.withResolvers<{ langOrder: string[] }>();
      vi.mocked(api.saveLangOrder).mockReturnValueOnce(slow.promise);
      enqueueOutbox({ kind: 'langOrder', order: ['ja'] });
      const replay = outbox.replay();
      clearOutbox();
      expect(outbox.replay()).toBe(replay);
      const switchProject = vi.fn();
      const pending = saves.flushForProject('switch', outbox.replay).then(switchProject);
      await vi.advanceTimersByTimeAsync(1);
      expect(switchProject).not.toHaveBeenCalled();
      slow.resolve({ langOrder: ['ja'] });
      await pending;
      expect(switchProject).toHaveBeenCalledWith(true);
    });
  });

  it('waits for every queued page when the periodic retry is already sending the first one', async () => {
    await act(async () => {
      const first = Promise.withResolvers<{ doc: PageDoc }>();
      const second = Promise.withResolvers<{ doc: PageDoc }>();
      write.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
      enqueueOutbox({ kind: 'page', doc: page(0), source: 'auto' });
      enqueueOutbox({ kind: 'page', doc: page(1), source: 'auto' });
      await vi.advanceTimersByTimeAsync(30_000);
      const ready = vi.fn();
      const pending = saves.flushForProject('switch', outbox.replay).then(ready);
      first.resolve({ doc: page(0) });
      await vi.advanceTimersByTimeAsync(1);
      expect(ready).not.toHaveBeenCalled();
      second.resolve({ doc: page(1) });
      await pending;
      expect(ready).toHaveBeenCalledWith(true);
      expect(write).toHaveBeenCalledTimes(2);
    });
  });

  it('keeps a newer page save behind an older retry and skips superseded queue entries', async () => {
    await act(async () => {
      const slow = Promise.withResolvers<{ doc: PageDoc }>();
      write.mockReturnValueOnce(slow.promise);
      enqueueOutbox({ kind: 'page', doc: page(0), source: 'auto' });
      enqueueOutbox({ kind: 'page', doc: page(1), source: 'auto' });
      const replay = outbox.replay();
      saves.schedule(page(0, 2));
      saves.leave();
      saves.schedule(page(1, 2));
      await vi.advanceTimersByTimeAsync(700);
      expect(write.mock.calls).toEqual([
        [page(0), 'auto'],
        [page(1, 2), 'auto'],
      ]);
      slow.resolve({ doc: page(0) });
      await replay;
      expect(await saves.flushForProject('switch', outbox.replay)).toBe(true);
      expect(write).toHaveBeenLastCalledWith(page(0, 2), 'auto');
      expect(write).toHaveBeenCalledTimes(3);
      expect(listOutbox()).toEqual([]);
    });
  });
});

it('merges first-open detection into the latest draft, respects confirm mode and ignores results after navigation', async () => {
  // Render a hook that returns no DOM. React only needs event targets for its root and document.
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', Object.assign(new EventTarget(), { HTMLIFrameElement: class {} }));
  vi.stubGlobal('fetch', vi.fn());
  const ownerDocument = new EventTarget();
  const root = createRoot(Object.assign(new EventTarget(), { nodeType: 1, tagName: 'DIV', ownerDocument }) as Element);
  let current!: ReturnType<typeof usePage>;
  function Reader({ sel }: { sel: Selection }) {
    current = usePage(sel);
    return null;
  }
  const open = (index: number) => act(async () => root.render(createElement(Reader, { sel: page(index) })));
  localStorage.setItem('manga-memo.save-mode', 'confirm');
  vi.mocked(api.page).mockImplementation(async (volume, chapter, index) => ({
    volume,
    chapter,
    chapterId: chapter,
    doc: page(index),
    exists: index !== 0,
    page: { index, files: { ja: 'test.png' }, filenames: {}, warnings: [], annotated: false },
  }));
  const first = Promise.withResolvers<DetectResult>();
  const later = Promise.withResolvers<DetectResult>();
  vi.mocked(api.detect).mockReturnValueOnce(first.promise).mockReturnValueOnce(later.promise);
  const result: DetectResult = {
    width: 10,
    height: 10,
    panels: [{ x: 0, y: 0, w: 1, h: 1 }],
    meta: { scale: 1, threshold: 0, ms: 1 },
  };
  try {
    await open(0);
    act(() => current.mutate((doc) => ({ ...doc, gridStep: 7 })));
    await act(async () => first.resolve(result));
    expect(current.doc).toMatchObject({ gridStep: 7, panels: [{ id: 'p1' }] });
    expect(current.dirty).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(701);
      await current.flush();
      window.dispatchEvent(new Event('beforeunload'));
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    await act(async () => {
      await current.commit();
    });
    act(() => {
      void current.detect();
    });
    await open(1);
    await act(async () => later.resolve(result));
    expect(current.doc).toMatchObject({ pageIndex: 1, panels: [] });
    expect(current.dirty).toBe(false);
  } finally {
    act(() => root.unmount());
  }
});
