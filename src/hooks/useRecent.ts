import { useCallback, useEffect, useRef, useState } from 'react';
import { readRecent, recentKey, recordVisit, withoutChapter, writeRecent } from '../lib/recent';
import type { RecentPage, Visit } from '../lib/recent';

export function useRecent(root: string, visit: Visit | null) {
  const [loaded, setLoaded] = useState('');
  const [recent, setRecent] = useState<RecentPage[]>([]);
  const current = useRef<RecentPage[]>([]);
  const readFailed = useRef(false);

  useEffect(() => {
    let active = true;
    setLoaded('');
    if (!root) return;
    const load = async () => {
      let rows: RecentPage[] = [];
      let failed = false;
      try {
        rows = await readRecent(root);
      } catch {
        failed = true;
      }
      if (!active) return;
      readFailed.current = failed;
      current.current = rows;
      setRecent(rows);
      setLoaded(root);
    };
    void load();
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === recentKey(root)) void load();
    };
    if (!window.mangaDesktop) window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
    };
  }, [root]);

  const ready = !!root && loaded === root;
  const save = useCallback(
    (next: RecentPage[]) => {
      if (!ready) return;
      current.current = next;
      setRecent(next);
      // If the profile cannot be read, leave it intact and use session history only.
      if (!readFailed.current) void writeRecent(root, next).catch(() => undefined);
    },
    [ready, root],
  );

  useEffect(() => {
    if (visit) save(recordVisit(current.current, visit));
  }, [visit, save]);

  return {
    recent: ready ? recent : [],
    remove: (entry: RecentPage) => save(withoutChapter(current.current, entry)),
    clear: () => save([]),
  };
}
