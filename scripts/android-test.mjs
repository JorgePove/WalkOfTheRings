/**
 * Recorre la app en un emulador de Android, como lo haría una persona, y deja capturas de cada paso.
 * Lo usa la acción «Probar la app de Android» (.github/workflows/android.yml).
 *
 * node scripts/android-test.mjs <carpeta con las dos copias de la app> <carpeta para las capturas> <hora del día>
 *
 * La copia de desarrollo solo sirve para apuntar pasos inventados en Health Connect. La que se prueba es la de verdad.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [apks, out, hour] = process.argv.slice(2);
const APP = 'io.github.jorgepove.walkoftherings';
const DEV = `${APP}.debug`;
const READ_STEPS = 'android.permission.health.READ_STEPS';
const PORT = 9333;
mkdirSync(out, { recursive: true });

// ---------------------------------------------------------------- El móvil

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
const shell = (command) => adb('shell', command).trim();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const log = (line) => {
  console.log(line);
  appendFileSync(join(out, 'resultado.txt'), `${line}\n`);
};

let shots = 0;
function shot(name) {
  shots += 1;
  writeFileSync(join(out, `${String(shots).padStart(2, '0')}-${name}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 }));
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (text) => text.replace(/&(?:#(\d+)|(\w+));/g, (all, code, name) => (code ? String.fromCodePoint(Number(code)) : (ENTITIES[name] ?? all)));

/** Lo que hay en pantalla, también fuera de la app. */
function nodes() {
  const xml = shell('uiautomator dump /sdcard/ui.xml > /dev/null 2>&1; cat /sdcard/ui.xml; rm -f /sdcard/ui.xml');
  return [...xml.matchAll(/<node ([^>]*)>/g)].map(([, attributes]) => {
    const get = (name) => decode(new RegExp(` ${name}="([^"]*)"`).exec(` ${attributes}`)?.[1] ?? '');
    const [x1, y1, x2, y2] = get('bounds').match(/-?\d+/g).map(Number);
    return { label: get('text') || get('content-desc'), id: get('resource-id'), type: get('class'), enabled: get('enabled') === 'true', x1, y1, x2, y2, x: (x1 + x2) >> 1, y: (y1 + y2) >> 1 };
  });
}

const labels = () => nodes().map((n) => n.label).filter(Boolean);
const press = ({ x, y }, hold) => shell(hold ? `input swipe ${x} ${y} ${x} ${y} ${hold}` : `input tap ${x} ${y}`);

/** Espera a que aparezca algo en una pantalla de Android. */
async function see(wanted, seconds = 15) {
  const matches = (n) => n.enabled && (wanted instanceof RegExp ? wanted.test(n.label) || wanted.test(n.id) : n.label === wanted);
  for (const end = Date.now() + seconds * 1000; ; await sleep(400)) {
    const node = nodes().findLast(matches);
    if (node) return node;
    if (Date.now() > end) return null;
  }
}

async function tapNative(wanted, seconds) {
  const node = await see(wanted, seconds);
  if (!node) throw new Error(`no aparece ${wanted}; se ve: ${labels().join(' | ')}`);
  press(node);
  await sleep(900);
}

const today = () => shell('date +%F');
const daysAgo = (n) => new Date(Date.parse(today()) - n * 86_400_000).toISOString().slice(0, 10);

async function walk(day, steps) {
  shell('logcat -b main -c');
  shell(`am broadcast --include-stopped-packages -n ${DEV}/${APP}.FakeStepsReceiver --es day ${day} --ei steps ${steps}`);
  for (let i = 0; i < 40; i += 1) {
    const line = shell('logcat -d -s FakeSteps').split('\n').find((l) => l.includes(day));
    if (line?.includes(`${day}: ${steps}`)) return;
    if (line) throw new Error(line);
    await sleep(300);
  }
  throw new Error(`no se han podido apuntar los pasos del ${day}`);
}

// ------------------------------------------------------------------ La web

/** Abre una conexión con la página de la app. El emulador la permite porque su Android es de desarrollo. */
async function connect() {
  let error;
  for (let i = 0; i < 60; i += 1) {
    try {
      const pid = shell(`pidof ${APP}`);
      adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
      const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const socket = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
      await new Promise((done, fail) => {
        socket.onopen = done;
        socket.onerror = () => fail(new Error('sin conexión con la página'));
      });
      return new Page(socket);
    } catch (e) {
      error = e;
      await sleep(500);
    }
  }
  throw new Error(`no se puede ver la página: ${error.message}`);
}

class Page {
  problems = [];
  /** Dónde empieza la página en la pantalla. Preguntarlo es lento y no cambia. */
  #corner = null;
  #next = 1;
  #waiting = new Map();

  constructor(socket) {
    this.socket = socket;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) this.#waiting.get(message.id)?.(message);
      else if (message.method === 'Runtime.exceptionThrown') this.problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
      else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') this.problems.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
      else if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) this.problems.push(message.params.args.map((a) => a.value ?? a.description).join(' '));
    };
    // Si la app se cierra antes de contestar, ya lo dirá el paso que la use.
    for (const method of ['Runtime.enable', 'Log.enable']) this.send(method).catch(() => undefined);
  }

  send(method, params = {}) {
    const id = this.#next++;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((done, fail) => {
      const timer = setTimeout(() => fail(new Error(`la página no contesta a ${method}`)), 30_000);
      this.#waiting.set(id, (message) => {
        clearTimeout(timer);
        this.#waiting.delete(id);
        if (message.error) fail(new Error(message.error.message));
        else done(message.result);
      });
    });
  }

  async run(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }

  /** Lo que se lee: la hoja abierta o, si no hay ninguna, la pantalla. */
  text() {
    return this.run(`([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.querySelector('#root'))?.innerText ?? ''`);
  }

  async reads(wanted, seconds = 15) {
    for (const end = Date.now() + seconds * 1000; ; await sleep(300)) {
      const text = await this.text();
      if (wanted instanceof RegExp ? wanted.test(text) : text.includes(wanted)) return text;
      if (Date.now() > end) throw new Error(`no se lee «${wanted}»; se lee: ${text.replace(/\s*\n\s*/g, ' | ')}`);
    }
  }

  /** Toca con el dedo el botón o enlace que lleva ese texto. Con `hold`, lo mantiene pulsado esos milisegundos. */
  async tap(name, hold) {
    const find = `(() => {
      const root = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
      const all = [...root.querySelectorAll('button, a, label, input, textarea')];
      const label = (e) => (e.getAttribute('aria-label') ?? e.innerText ?? '').trim();
      const found = all.find((e) => label(e) === ${JSON.stringify(name)}) ?? all.find((e) => label(e).includes(${JSON.stringify(name)})) ?? root.querySelector(${JSON.stringify(/^[#.]/.test(name) ? name : 'no-existe')});
      if (!found) return null;
      const before = found.getBoundingClientRect();
      if (before.top < 90 || before.bottom > innerHeight - 110) found.scrollIntoView({ block: 'center' });
      const box = found.getBoundingClientRect();
      return { x: (box.left + box.width / 2) * devicePixelRatio, y: (box.top + box.height / 2) * devicePixelRatio, disabled: found.disabled === true };
    })()`;
    let spot = null;
    for (let i = 0; i < 30 && (!spot || spot.disabled); i += 1) {
      if (i) await sleep(300);
      spot = await this.run(find);
    }
    if (!spot || spot.disabled) throw new Error(`no se puede tocar «${name}»; se lee: ${(await this.text()).replace(/\s*\n\s*/g, ' | ')}`);
    // Las hojas salen desde abajo: se espera a que el botón esté quieto.
    for (let i = 0, last; i < 10 && last !== spot.y; i += 1) {
      last = spot.y;
      await sleep(350);
      spot = (await this.run(find)) ?? spot;
    }
    this.#corner ??= nodes().find((n) => n.type === 'android.webkit.WebView') ?? null;
    const at = { x: Math.round(spot.x + (this.#corner?.x1 ?? 0)), y: Math.round(spot.y + (this.#corner?.y1 ?? 0)) };
    // Cuando el emulador se atasca, un toque corto puede contar como largo y la página no lo recibe.
    for (let i = 0; i < 3; i += 1) {
      if (i) log(`      El toque en «${name}» no ha llegado; se repite.`);
      await this.run(`window.touched = false; addEventListener('click', () => { window.touched = true; }, { capture: true, once: true })`);
      press(at, hold);
      await sleep(700);
      // Si el toque ha abierto otra app, puede que la página ya no conteste.
      const touched = await Promise.race([this.run('window.touched').catch(() => true), sleep(3000).then(() => true)]);
      if (hold || touched !== false) return;
    }
  }

  go(route) {
    return this.run(`location.hash = '#/${route}'; new Promise((done) => setTimeout(done, 900))`);
  }

  data() {
    return this.run('JSON.parse(AndroidTrip.load())');
  }
}

let page;

async function open(start = `am start -W -n ${APP}/.MainActivity`) {
  const result = shell(start);
  page = await connect();
  return Number(/TotalTime: (\d+)/.exec(result)?.[1] ?? 0);
}

const close = () => shell(`am force-stop ${APP}`);

/** Cierra las láminas abiertas: al llegar a un lugar o a un suceso salen solas. */
async function dismiss() {
  for (let i = 0; i < 20; i += 1) {
    const left = await page.run(`(async () => {
      const sheet = [...document.querySelectorAll('dialog[open]')].at(-1);
      if (!sheet) return false;
      (sheet.querySelector('.primary') ?? sheet.querySelector('button')).click();
      await new Promise((done) => setTimeout(done, 400));
      return true;
    })()`);
    if (!left) return;
  }
}
const back = async () => {
  shell('input keyevent KEYCODE_BACK');
  await sleep(900);
};
const inFront = () => /(?:topResumedActivity|mResumedActivity).*? (\S+)\/(\S+)/.exec(shell('dumpsys activity activities'))?.[1] ?? '';

// --------------------------------------------------------------- Recorrido

const results = [];
async function step(name, work) {
  const started = Date.now();
  try {
    const note = await work();
    results.push(true);
    log(`BIEN  ${name}${note ? `: ${note}` : ''} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  } catch (error) {
    results.push(false);
    log(`FALLA ${name}: ${error.message}`);
    if (ask('echo sigue') !== 'sigue') {
      log('El emulador se ha caído.');
      process.exit(2);
    }
    log(`      Delante está ${ask('dumpsys activity activities | grep -i resumedActivity').match(/u0 (\S+)/)?.[1] ?? 'nada'}.`);
    try {
      shot('fallo');
      // El paso siguiente empieza con la app recién abierta.
      close();
      await open();
    } catch (again) {
      log(`      ${again.message}`);
    }
  }
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Pasa por las pantallas de permisos de Health Connect y da el permiso. */
async function allowInHealthConnect() {
  await see(/:id\/(allow|dont_allow|primary_button_full)$|^(Permitir|Empezar|Allow|Get started)/, 20);
  for (let i = 0; i < 8; i += 1) {
    if (inFront() === APP) return;
    shot('permiso');
    log(`      Health Connect: ${labels().join(' | ')}`);
    const allow = nodes().find((n) => /:id\/allow$/.test(n.id) || /^(Permitir|Allow)$/.test(n.label));
    if (allow?.enabled) press(allow);
    else press((await see(/^(Permitir todo|Permitir todos|Allow all|Empezar|Get started|Continuar|Siguiente)$/, 3)) ?? (await see(/^(Pasos|Steps)$/, 3)));
    await sleep(1500);
  }
  throw new Error('no se ha podido dar el permiso');
}

async function pickFile(name) {
  if (!(await see(name, 6))) {
    await tapNative(/^(Mostrar raíces|Show roots)$/);
    await tapNative(/^(Descargas|Downloads)$/);
  }
  await tapNative(name);
}

/** Lo mismo que shell, pero un fallo no para nada. */
const ask = (command) => {
  try {
    return shell(command);
  } catch {
    return '';
  }
};

// El emulador reinicia el sistema para cambiar de idioma, cuando ya parecía listo.
// Se espera a verlo en español y quieto en la pantalla de inicio.
for (let i = 0, calm = 0; i < 150 && calm < 5; i += 1) {
  const ready = ask('am get-config').includes('es-rES') && /launcher/i.test(ask('dumpsys activity activities | grep -i resumedActivity'));
  calm = ready ? calm + 1 : 0;
  await sleep(1000);
}

// El paisaje cambia con la hora: unas pruebas son de día y otras de noche, se lancen cuando se lancen.
const shift = ((Number(hour) - new Date().getUTCHours() + 36) % 24) - 12;
shell(`cmd alarm set-timezone Etc/GMT${shift > 0 ? '-' : '+'}${Math.abs(shift)}`);

// Recién arrancado, Android sigue preparando cosas por detrás y todo va a tirones. Se espera a que se calme.
const ticks = () => ask('head -1 /proc/stat').split(/\s+/).slice(1, 9).map(Number);
async function idle() {
  const before = ticks();
  await sleep(2000);
  const spent = ticks().map((n, i) => n - before[i]);
  return (spent[3] + spent[4]) / spent.reduce((a, b) => a + b);
}
ask('logcat -G 16M');
const arrived = Date.now();
for (let calm = 0; calm < 3 && Date.now() - arrived < 120_000; ) calm = (await idle()) > 0.6 ? calm + 1 : 0;
log(`El emulador se ha calmado en ${Math.round((Date.now() - arrived) / 1000)} s`);

const sdk = Number(shell('getprop ro.build.version.sdk'));
const hasHealth = sdk >= 34;
log(`Android ${ask('getprop ro.build.version.release')} (API ${sdk}, extensión ${ask('getprop build.version.extensions.u') || '-'}), ${ask('dumpsys webviewupdate | grep "Current WebView"')}`);
log(`Pantalla: ${ask('wm size')}, ${ask('wm density')}; idioma ${ask('getprop persist.sys.locale')}; ${ask('date')}`);

shell('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global hide_error_dialogs 1; settings put secure show_ime_with_hard_keyboard 1');
adb('install', join(apks, 'release/app-release.apk'));

if (hasHealth) {
  await step('Pasos inventados en Health Connect', async () => {
    adb('install', join(apks, 'debug/app-debug.apk'));
    shell(`pm grant ${DEV} android.permission.health.WRITE_STEPS`);
    await walk(today(), 6000);
    await walk(daysAgo(1), 9000);
    await walk(daysAgo(12), 12_000);
  });
}

await step('Arranca', async () => {
  const ms = await open();
  await page.reads('¿Cómo te llamas?');
  await sleep(1500);
  shot('bienvenida');
  return `${ms} ms hasta la pantalla de inicio`;
});

await step('De la pantalla de inicio a la web, sin blancos', async () => {
  close();
  await sleep(1000);
  shell(`am start -n ${APP}/.MainActivity`);
  for (let i = 0; i < 9; i += 1) shot('arranque');
  await open();
  await page.reads('¿Cómo te llamas?');
});

await step('Encaje en la pantalla', async () => {
  const info = await page.run(`(() => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;width:var(--safe-top);height:var(--safe-bottom)';
    document.body.append(probe);
    const { width: top, height: bottom } = probe.getBoundingClientRect();
    probe.remove();
    return { ancho: innerWidth, alto: innerHeight, densidad: devicePixelRatio, arriba: top, abajo: bottom, oscuro: matchMedia('(prefers-color-scheme: dark)').matches, agente: navigator.userAgent.match(/Chrome\\/[\\d.]+/)[0] };
  })()`);
  const view = nodes().find((n) => n.type === 'android.webkit.WebView');
  return `${JSON.stringify(info)}, página en ${view.x1},${view.y1} – ${view.x2},${view.y2}`;
});

await step('Bienvenida con el teclado', async () => {
  await page.tap('#name');
  await sleep(1200);
  shell('input text Ana');
  await sleep(800);
  shot('teclado');
  const box = await page.run(`(() => { const b = document.querySelector('#name').getBoundingClientRect(); return [b.top, b.bottom, innerHeight]; })()`);
  await back();
  check(box[0] >= 0 && box[1] <= box[2], `el teclado tapa el campo: ${box}`);
  check(await page.run(`document.querySelector('#name').value === 'Ana'`), 'no se ha escrito el nombre');
  await page.tap('Empezar a caminar');
});

if (hasHealth) {
  await step('Permiso para leer los pasos', async () => {
    await page.reads('Camina con el móvil encima');
    await sleep(1500);
    shot('pedir-permiso');
    await page.tap('Leer mis pasos');
    await allowInHealthConnect();
    await page.reads('En marcha');
    await sleep(1500);
    shot('primer-suceso');
    await page.tap('En marcha');
    await page.reads('6.000 pasos hoy');
    await sleep(1000);
    shot('camino');
  });
} else {
  await step('Sin Health Connect se anotan a mano', async () => {
    await page.reads('La herencia de Bilbo');
    await page.tap('En marcha');
    await page.tap('Anotar pasos');
    await page.tap('+5.000');
    shot('anotar');
    await page.tap('Guardar');
    await page.reads('5.000 pasos hoy');
    await page.go('ajustes');
    await page.reads('no está Health Connect');
  });
}

let copy;
await step('Guardar una copia', async () => {
  copy = `walk-of-the-rings-${today()}.json`;
  await page.go('ajustes');
  await page.tap('Guardar copia');
  await see(/^(Guardar|GUARDAR|Save|SAVE)$/, 12);
  shot('guardar-copia');
  await tapNative(/^(Guardar|GUARDAR|Save|SAVE)$/);
  await page.reads('Copia guardada.');
  const saved = JSON.parse(shell(`cat /sdcard/Download/${copy}`));
  check(saved.profile.name === 'Ana', 'la copia no tiene el perfil');
  return shell(`ls -l /sdcard/Download/${copy}`);
});

await step('Recuperar otra copia', async () => {
  const saved = JSON.parse(shell(`cat /sdcard/Download/${copy}`));
  saved.profile.startDate = daysAgo(12);
  saved.days = { [daysAgo(5)]: { steps: 4000, source: 'manual' }, [daysAgo(1)]: { steps: 5000, source: 'manual' } };
  saved.phone = null;
  saved.companions = [{ id: 'amigo0001', name: 'Leo', cloak: 'noche', km: 40, updatedAt: daysAgo(2) }];
  const file = join(out, 'otra-copia.json');
  writeFileSync(file, JSON.stringify(saved));
  adb('push', file, '/sdcard/Download/otra-copia.json');
  shell('content call --uri content://media --method scan_volume --arg external_primary || true');
  await page.tap('Recuperar copia');
  await sleep(1500);
  shot('elegir-copia');
  await pickFile('otra-copia.json');
  await page.reads('¿Recuperar esta copia?');
  await page.tap('Sustituir mis datos');
  await page.go('camino');
  await sleep(6500);
  shot('copia-recuperada');
  const { days, phone } = await page.data();
  if (!hasHealth) return JSON.stringify(days);
  // 4.000 a mano, 9.000 del móvil en vez de los 5.000 escritos, 12.000 y 6.000 del móvil.
  const total = await page.run(`location.hash = '#/datos'; new Promise((done) => setTimeout(() => done(document.querySelector('#root').innerText), 900))`);
  check(total.includes('31.000'), `el total no es 31.000: ${total.slice(0, 400).replace(/\s*\n\s*/g, ' | ')}`);
  shot('datos');
  return JSON.stringify({ days, phone });
});

await step('Sucesos pendientes', async () => {
  await page.go('camino');
  await sleep(6500);
  shot('sucesos');
  const text = await page.text();
  await dismiss();
  return text.slice(0, 60).replace(/\s*\n\s*/g, ' | ');
});

await step('Mantener pulsado un botón no selecciona su texto', async () => {
  await page.tap(hasHealth ? 'Añadir pasos' : 'Anotar pasos', 1200);
  const selected = await page.run('getSelection().toString()');
  check(!selected, `se selecciona «${selected}»`);
  await dismiss();
});

if (hasHealth) {
  await step('Los pasos nuevos llegan al volver a la app', async () => {
    shell('input keyevent KEYCODE_HOME');
    await sleep(1500);
    await walk(today(), 9000);
    shell(`am start -n ${APP}/.MainActivity`);
    // Con estos pasos se llega a un lugar y sale su lámina.
    await page.reads('El roble de cuatro ramas', 20);
    await page.reads('Has llegado al kilómetro 22', 20);
    await sleep(1500);
    shot('llegada');
    await dismiss();
    await page.reads('9.000 pasos hoy');
  });

  await step('Y también con la app abierta', async () => {
    await walk(today(), 9800);
    await page.reads('9.800 pasos hoy', 80);
    shot('al-minuto');
  });
}

await step('Añadir pasos a mano y cerrar la app justo después', async () => {
  await page.tap(hasHealth ? 'Añadir pasos' : 'Anotar pasos');
  await page.tap('+1.000');
  await sleep(500);
  shot('anadir');
  await page.tap('Guardar');
  close();
  await open();
  await sleep(1500);
  await dismiss();
  await page.reads(hasHealth ? '10.800 pasos hoy' : '1.000 pasos hoy');
});

await step('Ampliar el mapa con dos dedos', async () => {
  await dismiss();
  await page.go('mapa');
  await page.reads(/Tierra Media/);
  await page.run(`document.querySelector('.map-head .segments button[aria-pressed="false"]')?.innerText.includes('Tierra') && document.querySelector('.map-head .segments button[aria-pressed="false"]').click(); new Promise((done) => setTimeout(done, 1500))`);
  shot('tierra-media');
  await page.send('Input.synthesizePinchGesture', { x: 200, y: 400, scaleFactor: 2.5, gestureSourceType: 'touch' });
  await sleep(1500);
  shot('tierra-media-ampliada');
});

// Lo que queda no depende del movimiento del paisaje, y sin él el emulador va mucho más deprisa.
await step('Con las animaciones del móvil quitadas', async () => {
  shell('settings put global animator_duration_scale 0');
  close();
  await open();
  check(await page.run(`matchMedia('(prefers-reduced-motion: reduce)').matches`), 'la web no se entera');
  await page.reads('pasos hoy');
});

await step('Botón Atrás', async () => {
  await dismiss();
  await page.tap(hasHealth ? 'Añadir pasos' : 'Anotar pasos');
  await page.reads('Otro día');
  await back();
  check(!(await page.run(`document.querySelector('dialog[open]') !== null`)), 'no cierra la hoja');
  await page.go('retos');
  await back();
  check((await page.run('location.hash')) === '#/camino', 'no vuelve a Camino');
  await back();
  check(inFront() !== APP, 'no sale de la app');
  await open();
});

await step('Compartir', async () => {
  await page.go('ajustes');
  await page.tap('Ver e invitar');
  await page.tap('Compartir mi enlace');
  await sleep(2500);
  shot('compartir');
  const shown = labels().join(' | ');
  await back();
  await page.reads('Compañía');
  await back();
  check(shown.includes('jorgepove.github.io/WalkOfTheRings/#/unirse/'), `el mensaje no lleva el enlace: ${shown}`);
});

const code = Buffer.from(JSON.stringify([1, 'amiga00002', 'Marta', 'musgo', 88.5, daysAgo(1)])).toString('base64url');
await step('Invitación con la app abierta', async () => {
  shell(`am start -a android.intent.action.VIEW -d "walkoftherings://unirse/${code}"`);
  await page.reads('Te ha mandado su posición');
  await sleep(800);
  shot('invitacion');
  await page.tap('Añadir a mi mapa');
  await page.tap('Ver en mi mapa');
  await sleep(2500);
  shot('mapa');
});

await step('Invitación con la app cerrada, desde el botón de la web', async () => {
  close();
  const newer = Buffer.from(JSON.stringify([1, 'amiga00002', 'Marta', 'musgo', 97, today()])).toString('base64url');
  await open(`am start -W 'intent://unirse/${newer}#Intent;scheme=walkoftherings;package=${APP};end'`);
  await page.reads('Actualizar en mi mapa');
  await page.tap('Actualizar en mi mapa');
  await back();
  check((await page.data()).companions.find((c) => c.name === 'Marta').km === 97, 'no se ha actualizado');
});

await step('Cada pantalla', async () => {
  for (const route of ['diario', 'retos', 'datos', 'ajustes']) {
    await page.go(route);
    await sleep(700);
    shot(route);
  }
});

await step('Cambiar a modo oscuro con la app abierta', async () => {
  await page.go('camino');
  shell('cmd uimode night yes');
  await sleep(2500);
  check(await page.run(`matchMedia('(prefers-color-scheme: dark)').matches`), 'la web sigue en claro');
  shot('camino-oscuro');
  await page.go('ajustes');
  await sleep(700);
  shot('ajustes-oscuro');
  await page.go('mapa');
  await sleep(1500);
  shot('mapa-oscuro');
});

await step('Privacidad', async () => {
  shell(`am start -W -a androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE -n ${APP}/.PrivacyActivity`);
  await sleep(1500);
  shot('privacidad');
  check(labels().includes('Qué hace la app con tus pasos'), 'no se abre');
  await back();
  shell('cmd uimode night no');
  await sleep(1500);
});

await step('Letra grande', async () => {
  close();
  shell('settings put system font_scale 1.3');
  const ms = await open();
  await page.reads('pasos hoy');
  await sleep(2500);
  shot('letra-grande');
  await page.go('ajustes');
  await sleep(700);
  shot('letra-grande-ajustes');
  close();
  shell('settings put system font_scale 1.0');
  await open();
  return `arranca en ${ms} ms`;
});

await step('Aviso de versión nueva', async () => {
  await page.run(`localStorage.setItem('walk-of-the-rings-version', JSON.stringify({ checkedAt: Date.now(), version: 'v9.9.9' })); location.hash = '#/camino'; location.reload()`);
  await sleep(2500);
  page = await connect();
  await page.reads('Hay una versión nueva de la app, la 9.9.9.');
  await sleep(1500);
  shot('version-nueva');
  await page.tap('Descargar');
  await sleep(4000);
  shot('descarga');
  const where = inFront();
  check(where !== APP, 'no sale al navegador');
  await open();
  await page.run(`localStorage.removeItem('walk-of-the-rings-version')`);
  return `lo abre ${where}`;
});

if (hasHealth) {
  await step('Quitar el permiso y volver a darlo', async () => {
    const before = await page.data();
    shell(`pm revoke ${APP} ${READ_STEPS}`);
    await sleep(1500);
    await open();
    await page.reads('Tu móvil puede contar los pasos por ti.');
    await page.reads('10.800 pasos hoy');
    shot('sin-permiso');
    await page.tap('Permitir');
    await sleep(2500);
    await tapNative(/:id\/dont_allow$|^(No permitir|Don.t allow|Cancelar|Cancel)$/);
    await page.reads('La app no tiene permiso para leer los pasos.');
    shot('permiso-negado');
    await page.tap('Abrir Health Connect');
    await sleep(2500);
    shot('health-connect');
    check(/health/i.test(inFront()), `no se abre Health Connect, sino ${inFront()}`);
    // La ayuda de Ajustes dice que se busque ahí la app. Según la versión, sale arriba o entre los permisos, más abajo.
    shell('input swipe 360 1300 360 300 400');
    await sleep(1200);
    shot('health-connect-permisos');
    log(`      Health Connect: ${labels().join(' | ')}`);
    shell(`pm grant ${APP} ${READ_STEPS}`);
    await open();
    await page.reads('Añadir');
    await page.reads('10.800 pasos hoy');
    return `antes ${JSON.stringify(before.days[today()])}, después ${JSON.stringify((await page.data()).days[today()])}`;
  });
}

await step('Sin conexión', async () => {
  close();
  shell('cmd connectivity airplane-mode enable');
  await open();
  await page.reads('pasos hoy');
  shell('cmd connectivity airplane-mode disable');
});

await step('Instalar encima conserva los datos', async () => {
  const before = JSON.stringify((await page.data()).profile);
  adb('install', '-r', join(apks, 'release/app-release.apk'));
  await open();
  await page.reads('pasos hoy');
  check(JSON.stringify((await page.data()).profile) === before, 'el perfil ha cambiado');
});

await step('Ritmo del dibujo', async () => {
  shell('settings put global animator_duration_scale 1');
  close();
  await open();
  return page.run(`(async () => {
    location.hash = '#/camino';
    await new Promise((done) => setTimeout(done, 5000));
    const canvas = document.querySelector('.landscape');
    const times = [];
    let last = performance.now();
    await new Promise((done) => {
      const tick = (now) => { times.push(now - last); last = now; if (times.length < 90) requestAnimationFrame(tick); else done(); };
      requestAnimationFrame(tick);
    });
    times.sort((a, b) => a - b);
    return 'lienzo de ' + canvas.width + '×' + canvas.height + ', mediana ' + times[45].toFixed(0) + ' ms por fotograma, el peor ' + times.at(-1).toFixed(0);
  })()`);
});

// Android cierra sin avisar una app que tarda más de cinco segundos en responder a un toque. También cuenta.
await step('Ningún cierre inesperado', () => {
  const mine = (line) => line.includes(APP) && !line.includes(DEV);
  const crashes = shell('logcat -b crash -d').split('\n').filter(mine);
  const stuck = ask('logcat -b main,system -d -v time | grep -A 6 "ANR in"').split('\n');
  if (stuck.some(mine)) writeFileSync(join(out, 'parada.txt'), ask('dumpsys dropbox --print data_app_anr'));
  check(!crashes.length, crashes.slice(0, 5).join('\n'));
  check(!stuck.some(mine), stuck.slice(0, 7).join('\n'));
});

log(`Errores de la página: ${page.problems.length ? `\n${page.problems.join('\n')}` : 'ninguno'}`);
writeFileSync(join(out, 'registro.txt'), shell(`logcat -d -v time | grep -iE "AndroidRuntime|FATAL|ANR in|${APP}|Capacitor|chromium" | tail -8000 || true`));
const failed = results.filter((ok) => !ok).length;
log(`${results.length - failed} de ${results.length} pasos bien`);
// La conexión con la página sigue abierta y el programa no terminaría solo.
process.exit(failed ? 1 : 0);
