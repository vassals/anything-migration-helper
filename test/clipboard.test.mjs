import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { copyWallet } from '../docs/clipboard.mjs';

test('all four page addresses match the README and have associated copy buttons', async () => {
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const entries = [...html.matchAll(/<code id="(wallet-[a-z]+)">([^<]+)<\/code><button[^>]+data-wallet="\1"/g)];
  assert.deepEqual(entries.map(([, id]) => id), ['wallet-evm', 'wallet-solana', 'wallet-tron', 'wallet-bitcoin']);
  for (const [, , address] of entries) {
    assert.ok(readme.includes(`\`${address}\``));
    const writes = [];
    const result = await copyWallet(address, { writeText: async value => writes.push(value) }, () => assert.fail('Unexpected fallback'));
    assert.equal(result, 'Address copied.');
    assert.deepEqual(writes, [address]);
  }
});

test('clipboard rejection selects the address and offers manual copying', async () => {
  let selected = false;
  const result = await copyWallet('address', { writeText: async () => { throw new Error('Denied'); } }, () => (selected = true));
  assert.ok(selected);
  assert.match(result, /Address selected/);
});

test('without clipboard or selection, offers manual selection and copying', async () => {
  assert.match(await copyWallet('address', undefined, () => false), /Select the address/);
});
