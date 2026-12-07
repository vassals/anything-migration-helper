import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectZip, inventory } from '../docs/zip.mjs';

// A central directory fixture with empty local entries. No private inputs.
function zip(items, options = {}) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, flags = 0, mode = 0] of items) {
    const path = Buffer.from(name);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(flags, 6); lh.writeUInt16LE(path.length, 26);
    local.push(lh, path);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50); cd.writeUInt16LE(0x0314, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(flags, 8);
    cd.writeUInt16LE(path.length, 28); cd.writeUInt32LE(mode, 38); cd.writeUInt32LE(offset, 42);
    central.push(cd, path);
    offset += lh.length + path.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(options.disk || 0, 4);
  end.writeUInt16LE(items.length, 8); end.writeUInt16LE(options.zip64 ? 0xffff : items.length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  const comment = Buffer.from(options.comment || '');
  end.writeUInt16LE(comment.length, 20);
  return new Blob([...local, options.corrupt ? Buffer.alloc(dir.length) : dir, end, comment]);
}

test('recognizes a multi-project export and does not expose filenames', async () => {
  const result = await inspectZip(zip([
    ['project/web/package.json'], ['project/web/pnpm-lock.yaml'], ['project/web/vite.config.ts'],
    ['project/mobile/app.config.js'], ['project/production.sql'], ['project/development.sql.gz'],
    ['project/.env.production'], ['project/.env.example'], ['project/public/icon.png'],
    ['project/EXPORT_NOTES.md'], ['project/files.zip'], ['project/node_modules/dependency/package.json'],
  ], {comment: 'example comment'}));
  assert.deepEqual(result, { count: 12, unsafe: 0, encrypted: 0, links: 0, manifests: 1, lockfiles: 1,
    web: 1, mobile: 1, sql: 2, prod: 1, dev: 1, env: 1, templates: 1, assets: 1, notes: 1, nested: 1 });
});
test('warns about suspicious paths, UNIX symlinks, and encrypted entries', async () => {
  const result = await inspectZip(zip([['../package.json'], ['C:\\exports\\app.zip'], ['login', 1, 0xa0000000], ['.env'] ]));
  assert.deepEqual([result.unsafe, result.links, result.encrypted, result.manifests, result.nested, result.env], [2, 1, 1, 0, 0, 1]);
});
test('empty and database-only archives are handled', async () => {
  assert.equal((await inspectZip(zip([]))).count, 0);
  const data = await inspectZip(zip([['production.sql'], ['development.sql']]));
  assert.equal(data.manifests, 0); assert.equal(data.sql, 2);
});
test('rejects invalid and truncated files, malformed directories, ZIP64 and split archives', async () => {
  for (const [blob, message] of [[new Blob(['not a zip']), /No ZIP directory/],
    [zip([['app.js']]).slice(0, -4), /No ZIP directory/], [zip([['app.js']], { corrupt: true }), /corrupt/],
    [zip([], { zip64: true }), /ZIP64/], [zip([], { disk: 1 }), /Split ZIP/]]) {
    await assert.rejects(inspectZip(blob), message);
  }
});
test('ignores common generated paths and treats env templates separately', () => {
  const data = inventory(['.git/.env', '__MACOSX/production.sql', '.next/server/package.json', '.env.d.ts', '.env.sample', 'key.pem', 'env.json']);
  assert.equal(data.manifests, 0); assert.equal(data.sql, 0); assert.equal(data.env, 2); assert.equal(data.templates, 1);
});
