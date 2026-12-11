import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { checkBrandAssets } from '../scripts/check-brand-assets.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
test('all three packages use the reviewed 512x512 PayAgentic logo', async () => {
  assert.equal((await checkBrandAssets(root)).length, 4);
});
async function mutation(run) {
  const dir = await mkdtemp(`${tmpdir()}/payagentic-brand-`);
  try {
    for (const p of ['claude-code', 'cursor', 'codex']) await cp(`${root}/${p}`, `${dir}/${p}`, { recursive: true });
    await run(dir);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
test('rejects missing manifest logo field', () => mutation(async dir => {
  const p = `${dir}/cursor/.cursor-plugin/plugin.json`;
  const m = JSON.parse(await readFile(p)); delete m.logo; await writeFile(p, JSON.stringify(m));
  await assert.rejects(checkBrandAssets(dir), /missing logo/);
}));
test('rejects an asset path outside the submitted package', () => mutation(async dir => {
  const p = `${dir}/cursor/.cursor-plugin/plugin.json`;
  const m = JSON.parse(await readFile(p)); m.logo = '../claude-code/.claude-plugin/icon.png'; await writeFile(p, JSON.stringify(m));
  await assert.rejects(checkBrandAssets(dir), /escapes package/);
}));
test('rejects wrong dimensions and a modified mark', () => mutation(async dir => {
  const p = `${dir}/cursor/assets/logo.png`; const original = await readFile(p);
  const resized = Buffer.from(original); resized.writeUInt32BE(256, 16); await writeFile(p, resized);
  await assert.rejects(checkBrandAssets(dir), /512x512/);
  const changed = Buffer.from(original); changed[changed.length - 1] ^= 1; await writeFile(p, changed);
  await assert.rejects(checkBrandAssets(dir), /differs/);
}));
