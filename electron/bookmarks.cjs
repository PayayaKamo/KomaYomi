const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const MAX_BYTES = 5 * 1024 * 1024;

function validateBookmarks(json) {
  if (typeof json !== 'string' || Buffer.byteLength(json) > MAX_BYTES || !Array.isArray(JSON.parse(json))) {
    throw new Error('Expected a bookmark array of at most 5 MiB');
  }
}

// The local server's port changes on restart, so Electron needs a store independent of the browser origin.
function createProfileHandlers(userData, contents, origin, namespace) {
  const directory = path.join(userData, namespace);

  function fileFor(event, root) {
    const frame = event.senderFrame;
    if (event.sender !== contents || !frame || frame !== contents.mainFrame) {
      throw new Error('Unexpected bookmark sender');
    }
    const url = new URL(frame.url);
    if (url.protocol !== 'http:' || url.origin !== origin) throw new Error('Unexpected bookmark origin');
    // A renderer-supplied library name is only a key. Never use it as a filesystem path.
    if (typeof root !== 'string' || !root || root.length > 32768) throw new Error('Invalid library root');
    return path.join(directory, createHash('sha256').update(root).digest('hex') + '.json');
  }

  return {
    read(event, root) {
      const file = fileFor(event, root);
      try {
        const stat = fs.lstatSync(file);
        if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error('Invalid bookmark file');
        const json = fs.readFileSync(file, 'utf8');
        validateBookmarks(json);
        return json;
      } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
      }
    },
    write(event, root, json) {
      const file = fileFor(event, root);
      validateBookmarks(json);
      fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
      const temp = `${file}.${randomUUID()}.tmp`;
      try {
        fs.writeFileSync(temp, json, { flag: 'wx', mode: 0o600 });
        fs.renameSync(temp, file);
      } finally {
        fs.rmSync(temp, { force: true });
      }
    },
  };
}

module.exports = {
  createBookmarkHandlers: (...args) => createProfileHandlers(...args, 'bookmarks'),
  createRecentHandlers: (...args) => createProfileHandlers(...args, 'recent'),
};
