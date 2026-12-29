import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { makeTempDir, removeDir } from '../helpers/tmp.ts';

const { createBookmarkHandlers, createRecentHandlers } = createRequire(import.meta.url)('../../electron/bookmarks.cjs');
const root = '/library/漫画';
const json = '[{"label":"もう一度"}]';
let userData: string;

beforeEach(() => {
  userData = makeTempDir('desktop-bookmarks');
});

afterEach(() => removeDir(userData));

function windowAt(port = 4123) {
  const origin = `http://127.0.0.1:${port}`;
  const senderFrame = { url: `${origin}/#/book/1/1` };
  const sender = { mainFrame: senderFrame };
  const { read, write } = createBookmarkHandlers(userData, sender, origin);
  return { read, write, recent: createRecentHandlers(userData, sender, origin), event: { sender, senderFrame } };
}

describe('desktop bookmark IPC', () => {
  it('keeps reading history separate from bookmarks across restarts', () => {
    const { event, recent, write } = windowAt();
    write(event, root, json);
    recent.write(event, root, '[{"pageIndex":3}]');
    const next = windowAt(5001);
    expect(next.read(next.event, root)).toBe(json);
    expect(next.recent.read(next.event, root)).toBe('[{"pageIndex":3}]');
    expect(next.recent.read(next.event, 'other')).toBeNull();
    expect(() => next.recent.read(event, root)).toThrow();
  });

  it('survives a server port change and isolates library keys under userData', () => {
    const { read, write, event } = windowAt();
    expect(read(event, root)).toBeNull();
    write(event, root, json);
    write(event, '../other.json', '[]');
    const restarted = windowAt(5123);
    expect(restarted.read(restarted.event, root)).toBe(json);
    expect(restarted.read(restarted.event, '../other.json')).toBe('[]');
    restarted.write(restarted.event, root, '[1]');
    expect(restarted.read(restarted.event, root)).toBe('[1]');
    expect(fs.readdirSync(userData)).toEqual(['bookmarks']);
    const files = fs.readdirSync(path.join(userData, 'bookmarks'));
    expect(files).toHaveLength(2);
    for (const file of files) expect(file).toMatch(/^[a-f0-9]{64}\.json$/);
  });

  it('rejects other windows, subframes, missing frames and unexpected origins', () => {
    const { read, write, event } = windowAt();
    const reject = (caller: unknown) => {
      expect(() => read(caller, root)).toThrow();
      expect(() => write(caller, root, json)).toThrow();
    };
    reject({ ...event, sender: { ...event.sender } });
    reject({ ...event, senderFrame: { ...event.senderFrame } });
    reject({ ...event, senderFrame: null });
    for (const url of ['http://127.0.0.1:41230/', 'http://localhost:4123/', 'blob:http://127.0.0.1:4123/abc']) {
      event.senderFrame.url = url;
      reject(event);
    }
    expect(fs.readdirSync(userData)).toEqual([]);
  });

  it('refuses invalid roots and invalid or oversized writes without losing saved data', () => {
    const { read, write, event } = windowAt();
    for (const invalid of [null, '', {}]) expect(() => write(event, invalid, json)).toThrow();
    write(event, root, json);
    // Character count is below the limit, UTF-8 byte length is above it.
    const oversized = JSON.stringify(['漫'.repeat(2 * 1024 * 1024)]);
    for (const invalid of [null, [], '{}', '[bad', oversized]) expect(() => write(event, root, invalid)).toThrow();
    expect(read(event, root)).toBe(json);
  });

  it('propagates corrupt and oversized reads and cleans up after a failed rename', () => {
    const { read, write, event } = windowAt();
    write(event, root, json);
    const directory = path.join(userData, 'bookmarks');
    const [name] = fs.readdirSync(directory);
    const file = path.join(directory, name);
    for (const invalid of ['{', '{}', '[]' + ' '.repeat(5 * 1024 * 1024)]) {
      fs.writeFileSync(file, invalid);
      expect(() => read(event, root)).toThrow();
    }
    fs.unlinkSync(file);
    fs.mkdirSync(file);
    expect(() => read(event, root)).toThrow();
    expect(() => write(event, root, json)).toThrow();
    expect(fs.readdirSync(directory)).toEqual([name]);
  });
});
