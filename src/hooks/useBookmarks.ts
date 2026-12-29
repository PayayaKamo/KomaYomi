import { useCallback, useEffect, useRef, useState } from 'react';
import { bookmarkKey, bookmarkStorageKey, parseBookmarks, readBookmarks, writeBookmarks } from '../lib/bookmarks';
import type { Bookmark } from '../lib/bookmarks';
import { t } from '../i18n';

export function useBookmarks(root: string) {
  const [marks, setMarks] = useState<Bookmark[]>([]);
  const [loadedRoot, setLoadedRoot] = useState('');
  const ready = !!root && loadedRoot === root;
  const readFailed = useRef(false);
  const revision = useRef<symbol>();
  const [open, setOpen] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const [notice, setNotice] = useState('');
  const timer = useRef<number>();

  useEffect(() => {
    let active = true;
    setLoadedRoot('');
    setMarks([]);
    setNotice('');
    setOpen(false);
    setTemporary(false);
    readFailed.current = false;
    if (!root) return;
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === bookmarkStorageKey(root)) setMarks(readBookmarks(root));
    };
    if (window.mangaDesktop) {
      void window.mangaDesktop
        .readBookmarks(root)
        .then(parseBookmarks)
        .then((list) => {
          if (active) setMarks(list);
        })
        .catch(() => {
          if (!active) return;
          // Never replace a file we couldn't read with an empty list.
          readFailed.current = true;
          setTemporary(true);
        })
        .finally(() => {
          if (active) setLoadedRoot(root);
        });
    } else {
      setMarks(readBookmarks(root));
      setLoadedRoot(root);
      window.addEventListener('storage', sync);
    }
    return () => {
      active = false;
      revision.current = undefined;
      window.removeEventListener('storage', sync);
      window.clearTimeout(timer.current);
    };
  }, [root]);

  const notify = useCallback((message: string) => {
    setNotice(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(''), 2600);
  }, []);

  const save = useCallback(
    async (next: Bookmark[], message?: string) => {
      if (!ready) return;
      setMarks(next);
      const version = Symbol();
      revision.current = version;
      let saved = false;
      if (window.mangaDesktop) {
        if (!readFailed.current) {
          try {
            await window.mangaDesktop.writeBookmarks(root, JSON.stringify(next));
            saved = true;
          } catch {
            // The in-memory list remains usable if the profile is full or locked.
          }
        }
      } else saved = writeBookmarks(root, next);
      if (revision.current !== version) return;
      setTemporary(!saved);
      if (!saved) notify(t('marks.temporary'));
      else if (message) notify(message);
    },
    [notify, root, ready],
  );

  const toggle = useCallback(
    (mark: Bookmark, showNotice = true) => {
      const key = bookmarkKey(mark);
      const existing = marks.find((item) => bookmarkKey(item) === key);
      if (existing && (existing.label || existing.due) && !window.confirm(t('marks.confirmRemove'))) return;
      const next = existing ? marks.filter((item) => item !== existing) : [mark, ...marks];
      void save(
        next,
        showNotice ? t(existing ? 'marks.removed' : mark.panelId ? 'marks.panelSaved' : 'marks.pageSaved') : undefined,
      );
    },
    [marks, save],
  );

  const update = useCallback(
    (mark: Bookmark) => {
      const key = bookmarkKey(mark);
      void save(marks.map((item) => (bookmarkKey(item) === key ? mark : item)));
    },
    [marks, save],
  );

  return { marks, ready, open, setOpen, temporary, notice, notify, toggle, update };
}
