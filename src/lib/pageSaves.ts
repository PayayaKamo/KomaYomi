import { api, type HistorySource } from '../api';
import { t } from '../i18n';
import type { PageDoc, ProjectActions } from '../types';
import { dropOutbox, enqueueOutbox, outboxKeyOf, pendingOutboxCount, type OutboxEntry } from './outbox';

export type SaveMode = 'auto' | 'confirm';
type Edit = { doc: PageDoc; source: HistorySource };
type SaveUpdate = { saving: boolean; dirty?: boolean; saved?: PageDoc; saveError?: string | null };

/** One editor, with a separate write chain for each page it still has in flight. */
export class PageSaves {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private writes = new Map<string, Promise<boolean>>();
  private session = 0;
  private edit: Edit | null = null;

  constructor(
    private mode: SaveMode,
    private readonly update: (state: SaveUpdate) => void,
  ) {}

  get pending() {
    return this.edit;
  }

  /** Only these edits may be sent by a timeout, navigation, or beforeunload. */
  get autosave() {
    return this.mode === 'auto' ? this.edit : null;
  }

  setMode(mode: SaveMode) {
    if (this.mode === mode) return;
    this.mode = mode;
    if (this.edit) this.schedule(this.edit.doc, this.edit.source);
  }

  clear() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.edit = null;
  }

  schedule(doc: PageDoc, source: HistorySource = 'auto') {
    this.clear();
    this.edit = { doc, source };
    if (this.mode === 'auto') this.timer = setTimeout(() => void this.flush(), 700);
  }

  /** Finish the old page without letting its response change the next editor. */
  leave() {
    if (this.autosave) void this.save(this.autosave);
    else this.clear();
    this.session++;
  }

  waitFor(page: Pick<PageDoc, 'volume' | 'chapter' | 'pageIndex'>) {
    return this.writes.get(outboxKeyOf(page));
  }

  /** Newer foreground edits must finish after a replay, never before a stale PUT. */
  replayPage = async (entry: Extract<OutboxEntry, { kind: 'page' }>) => {
    const { key, doc, source } = entry;
    // An active foreground write will either remove this entry or replace it on failure.
    if (this.writes.has(key)) return false;
    const request = api.savePage(doc, source);
    const tracked = request.then(
      () => true,
      () => false,
    );
    this.writes.set(key, tracked);
    try {
      await request;
      return true;
    } finally {
      if (this.writes.get(key) === tracked) this.writes.delete(key);
    }
  };

  /** Called after any required confirmation. A copy may intentionally omit a confirm-mode draft. */
  flushForProject = async (action: Parameters<ProjectActions['prepare']>[0], replay: () => Promise<void>) => {
    if (action !== 'copy' && this.mode === 'confirm' && this.edit && !(await this.commit(this.edit.doc))) return false;
    const saved = await this.flush(replay);
    // An edit or a failed write on a previous page may have arrived during the replay.
    return saved && !pendingOutboxCount() && (action === 'copy' || !this.edit);
  };

  /** A notes query must also see writes started by a timer or a previous page. */
  async flush(replay?: () => Promise<void>) {
    if (this.autosave) void this.save(this.autosave);
    // Join the complete replay. A retry may start its next page as the first one settles.
    const [results] = await Promise.all([Promise.all(this.writes.values()), replay?.()]);
    return results.every(Boolean) && !this.autosave && !this.writes.size;
  }

  async commit(doc: PageDoc) {
    const session = this.session;
    const active = this.edit ? undefined : this.waitFor(doc);
    const saved = await (active ?? this.save({ doc, source: 'manual' }));
    return saved && session === this.session && !this.edit && !this.waitFor(doc);
  }

  private save(edit: Edit) {
    this.clear();
    const session = this.session;
    const { doc, source } = edit;
    const key = outboxKeyOf(doc);
    const previous = this.writes.get(key);
    this.update({ saving: true });

    // Serialize revisions of a page so a slow older PUT cannot win on disk.
    const request: Promise<boolean> = Promise.resolve(previous).then(async () => {
      try {
        const res = await api.savePage(doc, source);
        dropOutbox(key);
        if (session === this.session) {
          const saving = this.writes.get(key) !== request;
          this.update({ saved: res.doc, saving, dirty: saving || !!this.edit, saveError: null });
        }
        return true;
      } catch (err) {
        const queued = enqueueOutbox({ kind: 'page', doc, source });
        if (session === this.session && this.writes.get(key) === request) {
          // The user may have kept typing while the request was in flight.
          this.edit ??= edit;
          const detail = err instanceof Error ? err.message : String(err);
          this.update({ saving: false, dirty: true, saveError: queued ? t('outbox.queued', { detail }) : detail });
        }
        return false;
      } finally {
        if (this.writes.get(key) === request) this.writes.delete(key);
      }
    });
    this.writes.set(key, request);
    return request;
  }
}
