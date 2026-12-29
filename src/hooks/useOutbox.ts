import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { t } from '../i18n';
import { dropOutbox, listOutbox, pendingOutboxCount, subscribeOutbox } from '../lib/outbox';
import type { OutboxEntry } from '../lib/outbox';
import type { PageSaves } from '../lib/pageSaves';

/** How often a queued write is retried while the tab stays open. */
const RETRY_INTERVAL_MS = 30_000;

/**
 * Send one queued write. Every branch is idempotent: page/config saves are PUT-style,
 * and the two "create" operations skip when a record with the same user-visible identity
 * already exists, so a retry after a lost response cannot duplicate it.
 */
async function replayEntry(entry: Exclude<OutboxEntry, { kind: 'page' }>): Promise<void> {
  switch (entry.kind) {
    case 'volumeDirs':
      await api.saveVolumeDirs(entry.volume, entry.dirs);
      return;
    case 'langOrder':
      await api.saveLangOrder(entry.order);
      return;
    case 'panelTemplate': {
      const { templates } = await api.panelTemplates();
      const exists = templates.some(
        (tpl) =>
          tpl.name === entry.input.name && tpl.volume === entry.input.volume && tpl.chapter === entry.input.chapter,
      );
      if (!exists) await api.savePanelTemplate(entry.input);
      return;
    }
    case 'alignPreset': {
      const { presets } = await api.alignPresets();
      const exists = presets.some(
        (preset) =>
          preset.name === entry.preset.name &&
          preset.volume === entry.preset.volume &&
          preset.chapter === entry.preset.chapter,
      );
      if (!exists) await api.saveAlignPreset(entry.preset);
      return;
    }
  }
}

/**
 * Replays writes queued by failed saves: on mount, when the browser reconnects, every 30s
 * while anything is pending, and on demand from the pending-count chip.
 */
export function useOutbox(replayPage: PageSaves['replayPage']) {
  const [count, setCount] = useState(pendingOutboxCount);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef<Promise<void> | null>(null);

  useEffect(() => subscribeOutbox(() => setCount(pendingOutboxCount())), []);

  const run = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (!pendingOutboxCount()) return;
    setSyncing(true);
    setError(null);
    let failures = 0;
    let detail: string | null = null;
    try {
      // Snapshot once: entries added while replaying are picked up on the next pass.
      for (const entry of listOutbox()) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
        try {
          // A foreground save can supersede an entry while another item is being retried.
          if (!listOutbox().some((item) => item.key === entry.key && item.at === entry.at)) continue;
          if (entry.kind === 'page') {
            if (!(await replayPage(entry))) continue;
          } else await replayEntry(entry);
          // Drop only the exact queued revision, never a newer write for the same target.
          dropOutbox(entry.key, entry.at);
        } catch (err) {
          failures += 1;
          detail ??= err instanceof Error ? err.message : String(err);
        }
      }
    } finally {
      setSyncing(false);
      setCount(pendingOutboxCount());
      setError(failures > 0 ? t('outbox.replayFailed', { count: failures, detail: detail ?? '' }) : null);
    }
  }, [replayPage]);

  // A project switch must join a retry already in progress, even when the queue
  // was cleared in another tab while the last request was in flight.
  const replay = useCallback(() => {
    running.current ??= run().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [run]);

  useEffect(() => {
    void replay();
    const onOnline = () => void replay();
    window.addEventListener('online', onOnline);
    const timer = window.setInterval(() => {
      if (pendingOutboxCount() > 0) void replay();
    }, RETRY_INTERVAL_MS);
    return () => {
      window.removeEventListener('online', onOnline);
      window.clearInterval(timer);
    };
  }, [replay]);

  return { count, syncing, error, replay };
}
