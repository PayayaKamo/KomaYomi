import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { collectNotes, exportVocabulary } from '../../server/notes.ts';
import { createEmptyDoc, readPageDoc, writePageDoc } from '../../server/storage.ts';
import type { Note, Panel } from '../../shared/types.ts';
import { runWithLang, t } from '../../server/messages/index.ts';
import { makeTempDir, removeDir, writeFile } from '../helpers/tmp.ts';

const dirs: string[] = [];

function tempDataRoot(): string {
  const root = makeTempDir('notes');
  dirs.push(root);
  return root;
}

afterEach(() => {
  while (dirs.length) removeDir(dirs.pop()!);
});

type NoteInput = Partial<Note> & Pick<Note, 'id' | 'text'>;

function makeNote(input: NoteInput): Note {
  return {
    scope: 'page',
    panelId: null,
    tags: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...input,
  };
}

function writePage(
  dataRoot: string,
  volume: string,
  chapter: string,
  pageIndex: number,
  panels: Panel[],
  notes: Note[],
): void {
  const doc = createEmptyDoc(volume, chapter, pageIndex);
  doc.panels = panels;
  doc.notes = notes;
  writePageDoc(dataRoot, doc, { skipHistory: true });
}

const RIGHT: Panel = { id: 'right', rect: { x: 0.55, y: 0.05, w: 0.4, h: 0.4 } };
const LEFT: Panel = { id: 'left', rect: { x: 0.05, y: 0.05, w: 0.4, h: 0.4 } };
const BOTTOM: Panel = { id: 'bottom', rect: { x: 0.05, y: 0.55, w: 0.9, h: 0.4 } };

function seedIndexedLibrary(dataRoot: string): void {
  writePage(
    dataRoot,
    'Vol1',
    '1',
    0,
    [LEFT, RIGHT, BOTTOM],
    [
      makeNote({
        id: 'n-page',
        text: '**Bold** and `code` with [link](https://x.test)',
        tags: ['tag1', 'tag2'],
        source: { url: 'https://www.example.com/post', title: 'Example Post' },
      }),
      makeNote({
        id: 'n-right',
        scope: 'panel',
        panelId: 'right',
        text: 'Right panel',
        tags: ['tag1'],
        source: { text: 'LLM chat' },
      }),
      makeNote({
        id: 'n-left',
        scope: 'panel',
        panelId: 'left',
        text: 'Left panel',
        source: { url: 'not a url' },
      }),
      makeNote({
        id: 'n-ghost',
        scope: 'panel',
        panelId: 'ghost',
        text: 'Ghost panel',
        tags: ['tag3'],
        source: { text: 'abcdefghijklmnopqrstuvwxyz1234' },
      }),
    ],
  );
  writePage(dataRoot, 'Vol1', '1', 1, [], [makeNote({ id: 'n-p2', text: 'Second page', tags: ['tag2'] })]);
  writePage(dataRoot, 'Vol1', '10', 0, [], [makeNote({ id: 'n-ten', text: 'Chapter ten' })]);
  writePage(dataRoot, 'Vol2', '1', 0, [], [makeNote({ id: 'n-other', text: 'Other volume' })]);
}

describe('collectNotes', () => {
  it('indexes every page and aggregates chapters, tags, sources and pages', () => {
    const dataRoot = tempDataRoot();
    seedIndexedLibrary(dataRoot);

    const index = collectNotes(dataRoot);

    expect(index.total).toBe(7);
    expect(index.notes).toHaveLength(7);
    expect(index.pages).toBe(4);

    const chapters = index.chapters
      .map((c) => `${c.volume}/${c.chapter}:${c.count}`)
      .sort((a, b) => a.localeCompare(b, 'en'));
    expect(chapters).toEqual(['Vol1/1:5', 'Vol1/10:1', 'Vol2/1:1']);

    const tagCounts = Object.fromEntries(index.tags.map((t) => [t.tag, t.count]));
    expect(tagCounts).toEqual({ tag1: 2, tag2: 2, tag3: 1 });
    expect(index.tags[0].count).toBe(2);

    const sourceCounts = Object.fromEntries(index.sources.map((s) => [s.domain, s.count]));
    expect(sourceCounts).toEqual({
      'example.com': 1,
      'LLM chat': 1,
      'not a url': 1,
      abcdefghijklmnopqrstuvwx: 1,
    });
  });

  it('builds an excerpt and keeps note metadata', () => {
    const dataRoot = tempDataRoot();
    seedIndexedLibrary(dataRoot);

    const hit = collectNotes(dataRoot).notes.find((n) => n.id === 'n-page')!;
    expect(hit.excerpt).toBe('Bold and code with link');
    expect(hit.scope).toBe('page');
    expect(hit.panelId).toBeNull();
    expect(hit.panelNo).toBeNull();
    expect(hit.domain).toBe('example.com');
    expect(hit.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(hit.updatedAt).toBe('2026-01-02T00:00:00.000Z');
  });

  it('truncates long excerpts with an ellipsis', () => {
    const dataRoot = tempDataRoot();
    writePage(dataRoot, 'Vol1', '1', 0, [], [makeNote({ id: 'long', text: 'x'.repeat(200) })]);

    const excerpt = collectNotes(dataRoot).notes[0].excerpt;
    expect(excerpt).toHaveLength(141);
    expect(excerpt.endsWith('…')).toBe(true);
  });

  it('numbers panel notes by reading order and leaves page or dangling notes unnumbered', () => {
    const dataRoot = tempDataRoot();
    seedIndexedLibrary(dataRoot);

    const byId = Object.fromEntries(collectNotes(dataRoot).notes.map((n) => [n.id, n]));
    expect(byId['n-right'].panelNo).toBe(1);
    expect(byId['n-left'].panelNo).toBe(2);
    expect(byId['n-ghost'].panelNo).toBeNull();
    expect(byId['n-ghost'].panelId).toBeNull();
    expect(byId['n-page'].panelNo).toBeNull();

    const chapterOne = collectNotes(dataRoot)
      .notes.filter((n) => n.volume === 'Vol1' && n.chapter === '1')
      .map((n) => n.id);
    expect(chapterOne).toEqual(['n-page', 'n-ghost', 'n-right', 'n-left', 'n-p2']);
  });

  it('sorts by volume, then numeric chapter, then page', () => {
    const dataRoot = tempDataRoot();
    writePage(dataRoot, 'Vol2', '1', 0, [], [makeNote({ id: 'other', text: 'Other' })]);
    writePage(dataRoot, 'Vol1', '10', 0, [], [makeNote({ id: 'ten', text: 'Ten' })]);
    writePage(dataRoot, 'Vol1', '1', 1, [], [makeNote({ id: 'two', text: 'Two' })]);
    writePage(dataRoot, 'Vol1', '1', 0, [], [makeNote({ id: 'one', text: 'One' })]);

    expect(collectNotes(dataRoot).notes.map((n) => n.text)).toEqual(['One', 'Two', 'Ten', 'Other']);
  });

  it('matches the free-text query against text, tags, title, url and source text', () => {
    const dataRoot = tempDataRoot();
    seedIndexedLibrary(dataRoot);

    const ids = (q: string) => [...new Set(collectNotes(dataRoot, { q }).notes.map((n) => n.id))].sort();
    expect(ids('bold')).toEqual(['n-page']);
    expect(ids('RIGHT PANEL')).toEqual(['n-right']);
    expect(ids('tag2')).toEqual(['n-p2', 'n-page']);
    expect(ids('example post')).toEqual(['n-page']);
    expect(ids('not a url')).toEqual(['n-left']);
    expect(collectNotes(dataRoot, { q: 'nothing-matches' })).toMatchObject({
      total: 0,
      pages: 0,
      notes: [],
      tags: [],
      sources: [],
    });
  });

  it('filters by tag, source domain, volume, chapter and page index', () => {
    const dataRoot = tempDataRoot();
    seedIndexedLibrary(dataRoot);

    expect(collectNotes(dataRoot, { tag: 'tag2' }).total).toBe(2);
    expect(collectNotes(dataRoot, { tag: 'missing' }).total).toBe(0);

    expect(collectNotes(dataRoot, { source: 'example.com' }).notes.map((n) => n.id)).toEqual(['n-page']);
    expect(collectNotes(dataRoot, { source: 'LLM chat' }).notes.map((n) => n.id)).toEqual(['n-right']);
    expect(collectNotes(dataRoot, { source: 'not a url' }).notes.map((n) => n.id)).toEqual(['n-left']);

    expect(collectNotes(dataRoot, { volume: 'Vol2' }).notes.map((n) => n.text)).toEqual(['Other volume']);
    expect(collectNotes(dataRoot, { chapter: '10' }).notes.map((n) => n.text)).toEqual(['Chapter ten']);
    expect(collectNotes(dataRoot, { pageIndex: 1 }).notes.map((n) => n.text)).toEqual(['Second page']);
    expect(collectNotes(dataRoot, { volume: 'Vol1', chapter: '1', pageIndex: 0 }).total).toBe(4);
  });

  it('slices with the limit but keeps the total and clamps small limits', () => {
    const dataRoot = tempDataRoot();
    seedIndexedLibrary(dataRoot);

    const limited = collectNotes(dataRoot, { limit: 2 });
    expect(limited.total).toBe(7);
    expect(limited.notes).toHaveLength(2);

    const zero = collectNotes(dataRoot, { limit: 0 });
    expect(zero.total).toBe(7);
    expect(zero.notes).toHaveLength(1);

    expect(collectNotes(dataRoot, { limit: 50_000 }).notes).toHaveLength(7);
  });

  it('keeps note anchors across saves and drops a cleared one', () => {
    const dataRoot = tempDataRoot();
    const anchored = makeNote({
      id: 'n-pin',
      scope: 'panel',
      panelId: 'right',
      text: 'Pinned',
      anchor: { x: 0.7, y: 0.2, lang: 'ja' },
    });
    writePage(dataRoot, 'Vol1', '1', 0, [RIGHT], [anchored]);

    const saved = readPageDoc(dataRoot, 'Vol1', '1', 0)!;
    expect(saved.notes[0].anchor).toEqual({ x: 0.7, y: 0.2, lang: 'ja' });

    // Clearing the pin must not let preserveUnknown resurrect it from the previous file.
    const cleared = { ...saved, notes: [{ ...saved.notes[0] }] };
    delete cleared.notes[0].anchor;
    writePageDoc(dataRoot, cleared, { skipHistory: true });
    expect(readPageDoc(dataRoot, 'Vol1', '1', 0)!.notes[0].anchor).toBeUndefined();
  });

  it('returns an empty index when the pages directory does not exist', () => {
    const dataRoot = tempDataRoot();
    expect(collectNotes(dataRoot)).toEqual({
      total: 0,
      vocabularyCount: 0,
      notes: [],
      chapters: [],
      tags: [],
      sources: [],
      pages: 0,
      warnings: [],
    });
  });

  it('skips a corrupt page, keeps indexing the rest and reports a warning', () => {
    const dataRoot = tempDataRoot();
    writePage(dataRoot, 'Vol1', '1', 0, [], [makeNote({ id: 'n1', text: 'ok' })]);
    writeFile(path.join(dataRoot, 'pages', 'Vol1', '1', '1.json'), '{ not json');

    const index = runWithLang('en', () => collectNotes(dataRoot));

    expect(index.total).toBe(1);
    expect(index.pages).toBe(1);
    expect(index.notes.map((n) => n.id)).toEqual(['n1']);
    expect(index.warnings).toEqual([t('WARN_PAGE_JSON_INVALID', { path: 'pages/Vol1/1/1.json' }, 'en')]);
  });
});

describe('vocabulary export', () => {
  it('shares the first-page filter over HTTP and allows read-only vocabulary downloads', async () => {
    const { startMangaServer } = await import('../../server/app.ts');
    const root = tempDataRoot();
    const data = path.join(root, 'annotations');
    const word = makeNote({ id: 'v', type: 'vocab', text: '木漏れ日', tags: ['自然 & 光'] });
    writePage(
      data,
      'V',
      '1',
      0,
      [],
      [word, { ...word, id: 'v2', text: '日差し' }, { ...word, id: 'other', type: 'background', text: '背景' }],
    );
    writePage(data, 'V', '1', 1, [], [{ ...word, text: '夕暮れ' }]);
    const { server, port } = await startMangaServer(root, 0, undefined, { dataDir: data });
    try {
      const endpoint = `http://127.0.0.1:${port}/api/notes`;
      const query = new URLSearchParams({ pageIndex: '0', tag: '自然 & 光', lang: 'zh', limit: '1' });
      const headers = { 'X-KomaYomi-Mode': 'read' };
      const preview = await fetch(`${endpoint}?${query}&vocabularyOnly=true`, { headers });
      expect(await preview.json()).toMatchObject({ total: 2, vocabularyCount: 2, pages: 1, notes: [{ id: 'v' }] });
      const download = await fetch(`${endpoint}/vocabulary?${query}`, { headers });
      expect(download.status).toBe(200);
      expect(await download.json()).toEqual(runWithLang('zh', () => exportVocabulary(data, { pageIndex: 0 })));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('counts only matching pages and keeps the preview and export filters in sync', () => {
    const root = tempDataRoot();
    const word = makeNote({
      id: 'word',
      type: 'vocab',
      text: '見上げる\n**look**, "up"\n例文',
      tags: ['verb', 'N3'],
      source: { title: '辞書', url: 'https://www.example.com/word', text: 'page 2' },
    });
    writePage(root, 'V', '1', 0, [], [word, { ...word, id: 'other', type: 'background', text: 'look' }]);
    writePage(root, 'V', '1', 1, [], [{ ...word, text: 'different' }]);
    writePage(root, 'V', '2', 0, [], [word]);
    const filter = { volume: 'V', chapter: '1', q: 'LOOK', source: 'example.com', tag: 'N3' };
    expect(collectNotes(root, { ...filter, limit: 1 })).toMatchObject({ total: 2, pages: 1, vocabularyCount: 1 });
    expect(collectNotes(root, { ...filter, vocabularyOnly: true })).toMatchObject({
      total: 1,
      pages: 1,
      vocabularyCount: 1,
      notes: [{ id: 'word', pageIndex: 0 }],
    });
    const { csv, count } = runWithLang('zh', () => exportVocabulary(root, filter));
    expect(count).toBe(1);
    expect(csv).toBe(
      '\uFEFF词条,释义,标签,卷,话,页,格,来源标题,来源网址,来源文本\r\n' +
        '"見上げる","**look**, ""up""\r\n例文","verb, N3","V","1","1","","辞書","https://www.example.com/word","page 2"\r\n',
    );
    expect(exportVocabulary(root, { ...filter, pageIndex: 1 }).count).toBe(0);
    expect(exportVocabulary(root, { ...filter, tag: 'missing' }).count).toBe(0);
    expect(exportVocabulary(root, { ...filter, source: 'other' }).count).toBe(0);
  });

  it('uses grouped reading order and protects all fields from spreadsheet formula interpretation', () => {
    const root = tempDataRoot();
    const doc = createEmptyDoc('V', '1', 1);
    doc.panels = [LEFT, RIGHT, BOTTOM];
    doc.groups = [{ id: 'g', name: 'pair', panelIds: ['bottom', 'right'] }];
    doc.notes = [
      makeNote({ id: 'right', scope: 'panel', panelId: 'right', text: 'single', type: 'vocab' }),
      makeNote({
        id: 'bottom',
        scope: 'panel',
        panelId: 'bottom',
        type: 'vocab',
        text: '=1+1\r\n  +2',
        tags: ['@tag'],
        source: { title: '-5', text: '＝text' },
        images: [{ id: 'img', name: 'private.png', dataUrl: 'data:image/png;base64,AAAA' }],
      }),
    ];
    writePageDoc(root, doc, { skipHistory: true });
    writeFile(path.join(root, 'pages', 'V', '1', '2.json'), '{ not json');
    const { csv, warnings } = runWithLang('ja', () => exportVocabulary(root));
    expect(warnings).toHaveLength(1);
    expect(csv.split('\r\n')).toEqual([
      '\uFEFF単語,意味,タグ,巻,話,ページ,コマ,出典タイトル,出典URL,出典テキスト',
      `"'=1+1","'  +2","'@tag","V","1","2","1","'-5","","'＝text"`,
      '"single","","","V","1","2","2","","",""',
      '',
    ]);
    expect(readPageDoc(root, 'V', '1', 1)!.notes[1].text).toBe('=1+1\r\n  +2');
  });

  it('exports every vocabulary note beyond both the UI and API limits', () => {
    const root = tempDataRoot();
    const notes = Array.from({ length: 2001 }, (_, i) => makeNote({ id: String(i), type: 'vocab', text: `word ${i}` }));
    writePage(root, 'V', '1', 0, [], notes);
    const index = collectNotes(root, { limit: 800 });
    expect(index.notes).toHaveLength(800);
    expect(index.vocabularyCount).toBe(2001);
    const { csv, count } = runWithLang('en', () => exportVocabulary(root, { limit: 1 }));
    expect(count).toBe(2001);
    expect(csv.startsWith('\uFEFFTerm,Definition,')).toBe(true);
    expect(csv.split('\r\n')).toHaveLength(2003);
    expect(csv).toContain('"word 2000"');
  });
});
