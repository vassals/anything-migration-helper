import { inspectZip } from './zip.mjs';
import { copyWallet } from './clipboard.mjs';

const input = document.querySelector('#zip');
const status = document.querySelector('#status');
const list = document.querySelector('#results');
let generation = 0;
function report(rows) {
  list.replaceChildren(...rows.map(([title, detail]) => {
    const item = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = title;
    item.append(label, document.createTextNode(` — ${detail}`));
    return item;
  }));
}
input.addEventListener('change', async () => {
  const id = ++generation;
  const file = input.files[0];
  list.replaceChildren();
  status.textContent = file ? 'Reading the ZIP directory…' : 'No ZIP selected.';
  if (!file) return;
  try {
    const r = await inspectZip(file);
    if (id !== generation) return;
    const rows = [];
    if (r.unsafe || r.links) rows.push(['Do not extract automatically', `${r.unsafe} suspicious paths and ${r.links} Unix symlink entries. Review them locally before extracting.`]);
    if (r.encrypted) rows.push(['Encrypted entries', `${r.encrypted}; the checker cannot verify their contents.`]);
    rows.push(
      ['App code', r.manifests || r.web || r.mobile ? `${r.manifests} package manifests, ${r.lockfiles} lockfiles, ${r.web} web and ${r.mobile} mobile markers. Check the actual app root.` : 'No common app markers found. You may have a data-only ZIP.'],
      ['Database', r.sql ? `${r.sql} dump candidates: ${r.prod} named production.sql and ${r.dev} named development.sql (including gzip variants). Verify a restore before switching.` : 'No dump markers found. If your app stores data, get a separate database export.'],
      ['Secrets', r.env ? `${r.env} potentially sensitive files. Keep them out of Git and Issues.` : `No common secret-file names found (${r.templates} env templates). Check your project settings for missing values.`],
      ['Assets', r.assets ? `${r.assets} files in common asset directories. Verify user uploads separately.` : 'No common asset directories found. Check your uploads and external storage.'],
    );
    if (r.notes) rows.push(['Export notes', 'Read EXPORT_NOTES.md locally for possible omissions.']);
    if (r.nested) rows.push(['Nested archives', `${r.nested} ZIPs were not inspected. Check each separately.`]);
    report(rows);
    status.textContent = `Inventory complete: ${r.count.toLocaleString('en-US')} ZIP entries. Contents not verified.`;
  } catch (error) {
    if (id === generation) status.textContent = error.message || 'Could not read the file.';
  } finally {
    if (id === generation) input.value = '';
  }
});

const copyStatus = document.querySelector('#copy-status');
for (const button of document.querySelectorAll('[data-wallet]')) {
  const address = document.getElementById(button.dataset.wallet);
  button.hidden = false;
  button.addEventListener('click', async () => {
    copyStatus.textContent = '';
    copyStatus.textContent = await copyWallet(address.textContent, navigator.clipboard, () => {
      const selection = window.getSelection();
      if (!selection) return false;
      const range = document.createRange();
      range.selectNodeContents(address);
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    });
  });
}
