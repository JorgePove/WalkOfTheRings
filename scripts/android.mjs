import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** Lo que comparten los programas que generan y publican la app de Android. */

export const root = resolve(import.meta.dirname, '..');
export const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
export const apkName = 'walk-of-the-rings.apk';

/** Huella de la firma de la app. Es pública: sirve para comprobar que un archivo es el nuestro. */
export const fingerprint = readFileSync(join(root, 'android/firma.sha256'), 'utf8').trim();

/** Ejecuta una orden y enseña lo que va diciendo. Si falla, se para todo. */
export const run = (command, options = {}) => execSync(command, { cwd: root, stdio: 'inherit', ...options });
/** Ejecuta un programa y devuelve lo que contesta. */
export const read = (command, args, options = {}) => execFileSync(command, args, { cwd: root, encoding: 'utf8', ...options }).trim();

/** Dónde están las herramientas en este PC: android/local.properties, que no se sube. */
export function localTools() {
  const file = join(root, 'android/local.properties');
  if (!existsSync(file)) throw new Error('Falta android/local.properties. docs/ANDROID.md explica cómo prepararlo.');
  const values = Object.fromEntries(
    readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map((line) => /^([\w.]+)=(.*)$/.exec(line))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/\\(.)/g, '$1')]),
  );
  return {
    sdk: values['sdk.dir'],
    signed: Boolean(values['signing.file']),
    env: { ...process.env, JAVA_HOME: values['jdk.dir'], ANDROID_HOME: values['sdk.dir'], ANDROID_USER_HOME: values['user.dir'], GRADLE_USER_HOME: values['gradle.dir'] },
  };
}

/** Comprueba que la app lleva nuestra firma, y no la de desarrollo. */
export function checkSignature(apk, { sdk, env }) {
  const tools = join(sdk, 'build-tools', readdirSync(join(sdk, 'build-tools')).sort().at(-1));
  const report = read(join(env.JAVA_HOME, 'bin/java'), ['-jar', join(tools, 'lib/apksigner.jar'), 'verify', '--print-certs', apk]);
  const found = /SHA-256 digest: ([0-9a-f]{64})/.exec(report)?.[1];
  if (found !== fingerprint) throw new Error(`La firma no es la de la app: ${found}`);
}
