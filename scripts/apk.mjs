/**
 * Genera la app de Android, firmada y lista para instalar: walk-of-the-rings.apk, en la carpeta del proyecto.
 *
 * npm run apk
 */
import { copyFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { apkName, checkSignature, localTools, root, run, version } from './android.mjs';

const tools = localTools();
if (!tools.signed) throw new Error('Falta la clave de la app: la línea signing.file de android/local.properties.');

run('npm run build');
run('npx cap sync android');
run(`${process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew'} --console=plain assembleRelease`, { cwd: join(root, 'android'), env: tools.env });

const apk = join(root, apkName);
copyFileSync(join(root, 'android/app/build/outputs/apk/release/app-release.apk'), apk);
checkSignature(apk, tools);
console.log(`\n${apkName}, versión ${version}, ${(statSync(apk).size / 1024 / 1024).toFixed(1)} MB. Firma comprobada.`);
