import fs from 'node:fs';
import type http from 'node:http';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBackupBuffer } from '../../server/backup.ts';
import { readLibraryConfig, writeLibraryConfig } from '../../server/library.ts';
import { importProject } from '../../server/project.ts';
import { createEmptyDoc, writePageDoc } from '../../server/storage.ts';
import { readZip } from '../../server/zip.ts';
import type { PageDoc } from '../../shared/types.ts';
import { solidPng } from '../helpers/fixtures.ts';
import { makeTempDir, removeDir, writeFile } from '../helpers/tmp.ts';

// Hold the write-back timer while real HTTP requests switch projects.
const delay = 1200;
process.env.KOMAYOMI_PROJECT_WRITEBACK_MS = String(delay);

const { startMangaServer } = await import('../../server/app.ts');
const { createProjectBuffer } = await import('../../server/project.ts');

const dirs: string[] = [];

function tempDir(prefix: string): string {
  const dir = makeTempDir(prefix);
  dirs.push(dir);
  return dir;
}

const PNG = solidPng(30, 40, 10);

function pageDoc(note: string, volume = 'Vol1'): PageDoc {
  return {
    ...createEmptyDoc(volume, '172', 0),
    notes: [
      {
        id: 'n1',
        scope: 'page',
        panelId: null,
        text: note,
        tags: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
  };
}

let base = '';
let server: http.Server;
let root = '';
let target = '';

async function call(
  method: string,
  url: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; json: unknown }> {
  const res = await fetch(`${base}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', Connection: 'close', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

function savedNote(file: string, volume = 'Vol1') {
  const page = readZip(fs.readFileSync(file)).find((entry) => entry.name === `pages/${volume}/172/0.json`);
  return (JSON.parse(page!.data.toString('utf8')) as PageDoc).notes[0].text;
}

async function queueEdit() {
  expect((await call('POST', '/api/project/open', { path: target })).status).toBe(200);
  expect((await call('PUT', '/api/page', pageDoc('last edit'))).status).toBe(200);
  expect((await call('GET', '/api/project/link')).json).toMatchObject({ path: target, pending: true });
}

beforeEach(async () => {
  root = tempDir('api-project');
  const dataRoot = path.join(root, 'data');
  // Simulate a container whose mounted library lives outside its working directory.
  const started = await startMangaServer(tempDir('api-cwd'), 0, undefined, {
    rawDir: path.join(root, 'raw'),
    dataDir: dataRoot,
    exportDir: path.join(root, 'exports'),
  });
  server = started.server;
  await new Promise<void>((resolve) => (server.listening ? resolve() : server.once('listening', () => resolve())));
  base = `http://127.0.0.1:${started.port}`;

  writeFile(path.join(root, 'raw', 'Vol1', 'ja', '172', '01.png'), PNG);
  writeLibraryConfig(dataRoot, { volumes: { Vol1: { title: 'Study volume' } } });
  writePageDoc(dataRoot, pageDoc('opened'));
  target = path.join(tempDir('api-project-file'), 'demo.mnproj');
  fs.writeFileSync(target, createProjectBuffer({ rootDir: root, storageMode: 'packaged' }).buffer);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  while (dirs.length) removeDir(dirs.pop()!);
});

describe('project write-back over HTTP', () => {
  it('exports and inspects a reference project against the mounted library', async () => {
    const exported = await call('POST', '/api/project/export', { mode: 'reference', name: 'mounted' });
    expect(exported.json).toMatchObject({
      file: 'mounted.mnproj',
      manifest: { pageCount: 1, images: 1, notes: { noteCount: 1 } },
      warnings: [],
    });
    const file = path.join(root, 'exports', 'mounted.mnproj');
    const data = fs.readFileSync(file).toString('base64');
    const inspected = await call('POST', '/api/project/inspect', { data });
    expect(inspected.json).toMatchObject({ images: 1, missingAssets: [], conflictCount: 0 });
    const byPath = await call('POST', '/api/project/open/inspect', { path: file });
    expect(byPath.json).toMatchObject({ info: { images: 1, missingAssets: [] } });
  });

  it('links the opened file, writes edits back automatically, and refuses writes in read mode', async () => {
    const linked = await call('POST', '/api/project/open', { path: target, conflict: 'overwrite' });
    expect(linked.status).toBe(200);
    expect((linked.json as { link: { path: string } }).link.path).toBe(target);
    expect((await call('GET', '/api/project/link')).json).toMatchObject({ linked: true });

    expect((await call('PUT', '/api/page', pageDoc('edited via api'))).status).toBe(200);
    vi.advanceTimersByTime(delay);

    const reopened = tempDir('api-project-check');
    importProject({ rootDir: reopened, buffer: fs.readFileSync(target), snapshot: false });
    expect(fs.readFileSync(path.join(reopened, 'raw', 'Vol1', 'ja', '172', '01.png'))).toEqual(PNG);
    expect(readLibraryConfig(path.join(reopened, 'data')).volumes?.Vol1.title).toBe('Study volume');
    const doc = JSON.parse(
      fs.readFileSync(path.join(reopened, 'data', 'pages', 'Vol1', '172', '0.json'), 'utf8'),
    ) as PageDoc;
    expect(doc.notes[0].text).toBe('edited via api');

    // Read-only mode must never write, not even through the manual save endpoint.
    expect((await call('POST', '/api/project/save', {}, { 'X-KomaYomi-Mode': 'read' })).status).toBe(403);

    const unlinked = await call('POST', '/api/project/unlink', {});
    expect(unlinked.json).toMatchObject({ removed: true, link: { linked: false } });
    // Unlinking keeps the file itself untouched.
    expect(fs.existsSync(target)).toBe(true);
  });

  it('flushes the old project before switching and leaves the new file untouched', async () => {
    const next = path.join(tempDir('next'), 'next.mnproj');
    const original = fs.readFileSync(target);
    writeFile(next, original);
    await queueEdit();
    expect((await call('POST', '/api/project/open', { path: next })).status).toBe(200);
    expect(savedNote(target)).toBe('last edit');
    expect((await call('GET', '/api/project/link')).json).toMatchObject({ path: next, pending: false });
    vi.advanceTimersByTime(delay);
    expect(fs.readFileSync(next)).toEqual(original);
    expect(fs.existsSync(`${next}.bak`)).toBe(false);
  });

  it('reads the just-flushed archive when reopening the same file', async () => {
    await queueEdit();
    expect((await call('POST', '/api/project/open', { path: target })).status).toBe(200);
    const page = path.join(root, 'data', 'pages', 'Vol1', '172', '0.json');
    expect((JSON.parse(fs.readFileSync(page, 'utf8')) as PageDoc).notes[0].text).toBe('last edit');
  });

  it('keeps the original link and working copy if the pending write-back fails', async () => {
    const next = path.join(tempDir('next'), 'next.mnproj');
    fs.copyFileSync(target, next);
    await queueEdit();
    fs.renameSync(target, `${target}.moved`);
    const open = () => call('POST', '/api/project/open', { path: next });
    expect((await open()).status).toBe(409);
    expect((await call('GET', '/api/project/link')).json).toMatchObject({ path: target, paused: true });
    // A paused write-back must not silently lose the edit on a second switch attempt.
    expect((await open()).status).toBe(409);
    fs.renameSync(`${target}.moved`, target);
    expect((await call('POST', '/api/project/save', {})).status).toBe(200);
    expect(savedNote(target)).toBe('last edit');
    expect(savedNote(next)).toBe('opened');
  });

  it('only flushes and imports an upload in write mode', async () => {
    const data = fs.readFileSync(target).toString('base64');
    await queueEdit();
    const banned = await call('POST', '/api/project/import', { data }, { 'X-KomaYomi-Mode': 'read' });
    expect(banned.status).toBe(403);
    expect(savedNote(target)).toBe('opened');
    expect((await call('POST', '/api/project/import', { data })).status).toBe(200);
    expect(savedNote(target)).toBe('last edit');
    expect((await call('GET', '/api/project/link')).json).toMatchObject({ linked: false, pending: false });
  });

  it('flushes before restoring a backup', async () => {
    const data = createBackupBuffer(path.join(root, 'data')).buffer.toString('base64');
    await queueEdit();
    expect((await call('POST', '/api/backup/restore', { data })).status).toBe(200);
    expect(savedNote(target)).toBe('last edit');
    expect((await call('GET', '/api/project/link')).json).toMatchObject({ linked: false, pending: false });
  });

  it('cancels the scheduled write when the user explicitly stops write-back', async () => {
    await queueEdit();
    const unlinked = await call('POST', '/api/project/unlink', {});
    expect(unlinked.json).toMatchObject({ removed: true, link: { linked: false, pending: false } });
    vi.advanceTimersByTime(delay);
    expect(savedNote(target)).toBe('opened');
  });

  it('flushes the demo copy before closing and restoring the original link', async () => {
    const source = tempDir('demo');
    const demo = path.join(source, 'built-in.mnproj');
    writeFile(path.join(source, 'raw', 'Demo', 'ja', '172', '01.png'), PNG);
    writePageDoc(path.join(source, 'data'), pageDoc('opened', 'Demo'));
    writeFile(demo, createProjectBuffer({ rootDir: source, storageMode: 'packaged' }).buffer);
    vi.stubEnv('KOMAYOMI_DEMO_PROJECT', demo);
    vi.stubEnv('KOMAYOMI_DEMO_COPY', path.join(tempDir('demo-copy'), 'copy.mnproj'));
    await queueEdit();
    const opened = await call('POST', '/api/project/demo/open', {});
    expect(opened.status).toBe(200);
    const copy = (opened.json as { demo: { copy: string } }).demo.copy;
    expect(savedNote(target)).toBe('last edit');
    expect((await call('POST', '/api/project/import', { data: '' })).status).toBe(400);
    expect((await call('GET', '/api/project/link')).json).toMatchObject({ path: copy });
    expect((await call('PUT', '/api/page', pageDoc('demo edit', 'Demo'))).status).toBe(200);
    const closed = await call('POST', '/api/project/demo/close', {});
    expect(closed.json).toMatchObject({ link: { path: target, pending: false } });
    vi.advanceTimersByTime(delay);
    expect(savedNote(copy, 'Demo')).toBe('demo edit');
    expect(savedNote(demo, 'Demo')).toBe('opened');
    expect(savedNote(target)).toBe('last edit');
    expect((await call('POST', '/api/project/demo/open', {})).status).toBe(200);
    const page = path.join(root, 'data', 'pages', 'Demo', '172', '0.json');
    expect((JSON.parse(fs.readFileSync(page, 'utf8')) as PageDoc).notes[0].text).toBe('demo edit');
  });
});
