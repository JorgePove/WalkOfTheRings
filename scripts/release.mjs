/**
 * Publica en GitHub la versión que pone en package.json, con sus novedades.
 *
 * npm run publicar -- "Qué hay de nuevo"
 *
 * La app se genera y se firma en este PC, porque la clave no sale de él. Después se sube en una rama de paso,
 * y la acción «Publicar la app» crea la versión y borra la rama.
 */
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apkName, read, root, run, version } from './android.mjs';

const news = process.argv.slice(2).join(' ').trim();
if (!news) throw new Error('Cuenta qué hay de nuevo: npm run publicar -- "…"');

const git = (...args) => read('git', args);
if (git('branch', '--show-current') !== 'main') throw new Error('Las versiones se publican desde main.');
if (git('status', '--porcelain')) throw new Error('Hay cambios sin confirmar.');
git('fetch', 'origin');
if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) throw new Error('main no está igual que en GitHub.');
if (git('ls-remote', '--tags', 'origin', `refs/tags/v${version}`)) throw new Error(`La ${version} ya está publicada. Sube el número en package.json.`);

run('npm test');
run('npm run apk');

// La rama de paso se prepara en otra carpeta para no tocar esta.
const branch = `version-${version}`;
const folder = mkdtempSync(join(tmpdir(), 'walk-of-the-rings-'));
const there = (...args) => read('git', args, { cwd: folder });
try {
  git('worktree', 'add', '--quiet', '-b', branch, folder);
  copyFileSync(join(root, apkName), join(folder, apkName));
  writeFileSync(join(folder, 'novedades.md'), `${news}\n`);
  there('add', '--force', apkName, 'novedades.md');
  there('commit', '--quiet', '-m', `Versión ${version}`);
  there('push', '--quiet', 'origin', branch);
} finally {
  git('worktree', 'remove', '--force', folder);
  git('branch', '-D', branch);
  rmSync(folder, { recursive: true, force: true });
}
console.log(`\nVersión ${version} subida. En un minuto estará en https://github.com/JorgePove/WalkOfTheRings/releases/latest`);
