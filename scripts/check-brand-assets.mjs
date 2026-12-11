import { readFile, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const APPROVED_LOGO_SHA256 = '389ea677cfbb48bede3ab2c84be022a862cb58b6a5c55cececc40bc4274ae4fb';
export async function checkBrandAssets(root) {
  const base = await realpath(root);
  const entries = [
    ['claude-code', '.claude-plugin/icon.png', null, null],
    ['cursor', 'assets/logo.png', '.cursor-plugin/plugin.json', ['logo']],
    ['codex/plugins/payagentic', 'assets/logo.png', '.codex-plugin/plugin.json', ['interface', 'logo']],
    ['codex/plugins/payagentic', 'assets/logo.png', '.codex-plugin/plugin.json', ['interface', 'composerIcon']],
  ];
  const checks = [];
  for (const [pkg, asset, manifestName, keys] of entries) {
    const packageRoot = await realpath(resolve(base, pkg));
    let relativePath = asset;
    if (manifestName) {
      const manifest = JSON.parse(await readFile(resolve(packageRoot, manifestName), 'utf8'));
      relativePath = keys.reduce((value, key) => value?.[key], manifest);
      if (typeof relativePath !== 'string' || !relativePath) throw new Error(`${pkg}: missing ${keys.join('.')}`);
    }
    const absolute = await realpath(resolve(packageRoot, relativePath));
    if (!absolute.startsWith(packageRoot + sep)) throw new Error(`${pkg}: logo escapes package`);
    const bytes = await readFile(absolute);
    if (bytes.length < 24 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error(`${pkg}: invalid PNG`);
    if (bytes.readUInt32BE(16) !== 512 || bytes.readUInt32BE(20) !== 512) throw new Error(`${pkg}: expected 512x512 logo`);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    if (sha256 !== APPROVED_LOGO_SHA256) throw new Error(`${pkg}: logo differs from reviewed PayAgentic mark`);
    checks.push({ package: pkg, field: keys?.join('.') || 'directory icon convention', path: relativePath, width: 512, height: 512, sha256 });
  }
  return checks;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify({ checks: await checkBrandAssets(resolve(dirname(fileURLToPath(import.meta.url)), '..')) }, null, 2));
}
