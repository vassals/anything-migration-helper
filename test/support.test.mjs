import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('all four clipboard targets match the README and buttons have unique labels', async () => {
  const html = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const cards = [...html.matchAll(/<li id="(wallet-[a-z]+)" class="wallet">\s*<h3>[^<]+ <span>[^<]+<\/span><\/h3>\s*<code>([A-Za-z0-9]+)<\/code>\s*<button type="button" data-network="([^"]+)" aria-label="Copy \3 address" hidden>/g)];
  assert.deepEqual(cards.map(([, id]) => id), ['wallet-evm', 'wallet-solana', 'wallet-tron', 'wallet-bitcoin']);
  assert.equal(new Set(cards.map(([, , address]) => address)).size, 4);
  for (const [, id, address] of cards) {
    assert.ok(readme.includes(`/#${id}`));
    assert.ok(readme.includes(`\n${address}\n`));
  }
});
