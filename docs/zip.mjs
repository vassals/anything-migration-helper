// Inspect only the ZIP central directory. Never read or extract entry contents.
const TAIL = 22 + 65535;
const MAX_DIRECTORY = 8 * 1024 * 1024;
const MAX_ENTRIES = 20000;
const decoder = new TextDecoder();
const fail = message => { throw new Error(message); };
const read = async (file, start, end) => new DataView(await file.slice(start, end).arrayBuffer());

export async function inspectZip(file) {
  const tailStart = Math.max(0, file.size - TAIL);
  const tail = await read(file, tailStart, file.size);
  const u16 = (v, i) => v.getUint16(i, true);
  const u32 = (v, i) => v.getUint32(i, true);
  let end = tail.byteLength - 22;
  for (; end >= 0; end--) {
    if (u32(tail, end) === 0x06054b50 && end + 22 + u16(tail, end + 20) === tail.byteLength) break;
  }
  if (end < 0) fail('No ZIP directory found. Download the complete export and try again.');
  const count = u16(tail, end + 10);
  const length = u32(tail, end + 12);
  const offset = u32(tail, end + 16);
  if (count === 0xffff || length === 0xffffffff || offset === 0xffffffff) fail('ZIP64 is not supported. Use your archive manager to list the files locally and follow the checklist below.');
  if (u16(tail, end + 4) || u16(tail, end + 6) || u16(tail, end + 8) !== count) fail('Split ZIP archives are not supported.');
  if (count > MAX_ENTRIES || length > MAX_DIRECTORY) fail('The ZIP directory is too large for this checker. Use your archive manager locally.');
  if (offset + length > tailStart + end) fail('The ZIP directory is incomplete or corrupt.');
  const directory = await read(file, offset, offset + length);
  const paths = [];
  let encrypted = 0;
  let unsafe = 0;
  let links = 0;
  let i = 0;
  for (let entry = 0; entry < count; entry++) {
    if (i + 46 > length || u32(directory, i) !== 0x02014b50) fail('The ZIP directory is incomplete or corrupt.');
    const nameLength = u16(directory, i + 28);
    const next = i + 46 + nameLength + u16(directory, i + 30) + u16(directory, i + 32);
    if (!nameLength || next > length) fail('The ZIP directory is incomplete or corrupt.');
    let path = decoder.decode(new Uint8Array(directory.buffer, i + 46, nameLength)).replaceAll('\\', '/');
    if (u16(directory, i + 8) & 1) encrypted++;
    if ((u16(directory, i + 4) >> 8) === 3 && (u32(directory, i + 38) >>> 28) === 0xa) links++;
    if (path.startsWith('/') || /^[a-z]:/i.test(path) || path.split('/').includes('..') || /[\x00-\x1f\x7f]/.test(path)) unsafe++;
    else if (!path.endsWith('/')) paths.push(path.replace(/^(\.\/)+/, ''));
    i = next;
  }
  return { count, unsafe, encrypted, links, ...inventory(paths) };
}

export function inventory(paths) {
  const result = { manifests: 0, lockfiles: 0, web: 0, mobile: 0, sql: 0, prod: 0, dev: 0,
    env: 0, templates: 0, assets: 0, notes: 0, nested: 0 };
  for (const original of paths) {
    const path = original.toLowerCase();
    const parts = path.split('/');
    if (parts.some(part => ['node_modules', '.git', '__macosx', '.next', '.expo'].includes(part))) continue;
    const file = parts.at(-1);
    if (file === 'package.json') result.manifests++;
    if (/^(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?)$/.test(file)) result.lockfiles++;
    if (/^(index\.html|(?:next|vite|react-router)\.config\..+|vercel\.json)$/.test(file)) result.web++;
    if (/^(eas\.json|app\.config\..+|pubspec\.yaml)$/.test(file) || (file === 'package.json' && parts.includes('mobile'))) result.mobile++;
    if (/\.(?:sql(?:\.gz)?|dump|backup)$/.test(file)) result.sql++;
    if (/^production\.sql(?:\.gz)?$/.test(file)) result.prod++;
    if (/^development\.sql(?:\.gz)?$/.test(file)) result.dev++;
    if (/^\.env(?:$|[.-])/.test(file) && !/\.d\.ts$/.test(file)) {
      if (/(?:^|[.-])(?:example|sample|template|dist)(?:$|[.-])/.test(file)) result.templates++;
      else result.env++;
    } else if (/^(?:secrets?\.(?:json|txt|ya?ml)|env\.json|\.npmrc)$/.test(file) || /^id_(?:rsa|ed25519)$|\.(?:pem|p12|pfx|key)$/.test(file)) result.env++;
    if (parts.slice(0, -1).some(part => ['assets', 'uploads', 'public', 'storage'].includes(part))) result.assets++;
    if (file === 'export_notes.md') result.notes++;
    if (/\.zip$/.test(file)) result.nested++;
  }
  return result;
}
