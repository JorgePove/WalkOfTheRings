# App de Android

Es la misma web dentro de una app hecha con [Capacitor](https://capacitorjs.com), más un poco de código propio de Android para leer los pasos.

- **Nombre interno:** `io.github.jorgepove.walkoftherings`. No se puede cambiar: para Android, otro nombre es otra app.
- **Descarga:** https://github.com/JorgePove/WalkOfTheRings/releases/latest/download/walk-of-the-rings.apk. Siempre lleva a la última versión.
- **Requisitos:** Android 14 para que cuente los pasos sola. Se instala desde Android 8, pero ahí hay que anotarlos a mano si no está Health Connect.

## Instalarla en un móvil

1. Abre el enlace de descarga en el móvil y espera a que termine.
2. Abre el archivo. Si Android avisa de que viene de una fuente desconocida, permite a tu navegador instalar apps y vuelve atrás.
3. Si Play Protect pregunta, elige instalarla igualmente: la app no está en la tienda de Google.
4. Al empezar, pulsa «Leer mis pasos» y da el permiso.

Para seguir con un viaje empezado en la web: en la web, Ajustes, «Guardar copia». En la app, «Recuperar una copia», antes de crear el caminante.

### Si los pasos no suben

1. Anda un poco y espera unos minutos. El móvil los apunta por tandas, como mucho una vez por minuto, y no cuenta los de antes de dar el permiso.
2. En la app, Ajustes, «Pasos del móvil» dice si falta el permiso o si el móvil no cuenta por sí solo.
3. Actualiza el móvil. En los ajustes de Android hay también una «Actualización del sistema de Google Play», que es la que trae el contador.
4. Si usas un reloj, Samsung Health o Google Health, permite en los ajustes de esa app que guarde los pasos en Health Connect.

## De dónde salen los pasos

De Health Connect, la parte de Android que guarda los datos de salud. La app solo lee, y solo pasos.

- Desde Android 14, con las actualizaciones de Google Play al día, el móvil cuenta los pasos por sí mismo en cuanto una app tiene permiso para leerlos. Empieza a contar en ese momento.
- También llegan los de un reloj o de otra app, como Google Health o Samsung Health, si tienen permiso para guardarlos en Health Connect. No se cuentan dos veces.
- Con el permiso normal se ven los pasos desde 30 días antes de darlo. Si el viaje empezó antes, la app pide otro permiso más.
- Se leen al abrir la app, al volver a ella y cada minuto mientras está en pantalla. Con la app cerrada no se lee nada.

Cada día vale la suma de lo que cuenta el móvil y lo que se añade a mano como «sin el móvil». Si de ese día solo había un total escrito a mano, vale el mayor de los dos. Las reglas están en `src/domain/steps.ts`.

## Publicar una versión nueva

1. Sube el número de `version` en `package.json`. Android no acepta instalar encima una versión con el mismo número o menor.
2. Confirma y sube los cambios a `main`.
3. Ejecuta:

```sh
npm run publicar -- "Qué hay de nuevo"
```

Pasa los tests, genera la app, la firma en este PC y la sube en una rama de paso. La acción «Publicar la app» comprueba la firma, crea la versión en GitHub y borra la rama. La app de cada persona pregunta una vez al día si hay una versión nueva y ofrece descargarla.

`npm run apk` solo genera el archivo `walk-of-the-rings.apk`, sin publicarlo.

## La clave

Android solo actualiza una app si la nueva lleva la misma firma. La clave está **fuera del repositorio**, en la carpeta `Walk Of The Rings - clave`, al lado de la del proyecto. Su huella pública está en `android/firma.sha256`.

- Si se pierde, no se pueden sacar más actualizaciones: cada persona tendría que guardar una copia de su viaje, desinstalar la app e instalar otra.
- Conviene tener una copia de esa carpeta en otro sitio.
- Nunca se sube a GitHub.

## Preparar otro PC

Hacen falta Java 21 (JDK), el SDK de Android (`platforms;android-37.0`, `build-tools;37.0.0` y `platform-tools`) y la carpeta de la clave. Después se crea `android/local.properties`, que no se sube:

```properties
sdk.dir=D\:\\Android\\sdk
jdk.dir=D\:\\Android\\jdk
gradle.dir=D\:\\Android\\gradle
user.dir=D\:\\Android\\user
signing.file=D\:\\Proyectos Claude\\Walk Of The Rings - clave\\firma.properties
```

En el PC actual todo está en `D:\Android`, sin instalar nada en Windows. Esa carpeta se puede borrar para ganar espacio y volver a descargarse; la de la clave, no.

## El código

| Archivo | Qué hace |
| --- | --- |
| `capacitor.config.json` | Nombre, colores y versión mínima del navegador interno |
| `android/app/src/main/AndroidManifest.xml` | Permisos, enlaces que abren la app y copia de seguridad |
| `…/MainActivity.kt` | Arranque y pantalla de inicio |
| `…/StepsPlugin.kt` | Permiso y lectura de pasos. Lo usa `src/data/health.ts` |
| `…/PhonePlugin.kt` | Compartir y guardar archivos. Lo usa `src/data/phone.ts` |
| `…/TripFile.kt` | El viaje, en un archivo. Lo usa `src/data/store.ts` |
| `…/PrivacyActivity.kt` | Qué hace la app con los pasos. Health Connect obliga a tenerla |
| `android/app/src/debug/` | Solo en la copia de desarrollo: apunta pasos inventados |
| `src/data/platform.ts` | Saber si es la app o la web, y los enlaces de descarga |
| `src/app/native.ts` | Botón Atrás, enlaces recibidos y barra de estado |
| `android/app/src/main/res/drawable/` | Icono en vectores, con el mismo dibujo que `public/icon.svg` |

El resto es la web. Después de cambiarla hay que compilarla y copiarla (`npm run build` y `npx cap sync android`); `npm run apk` ya lo hace.

## Probar

- **En el navegador:** http://localhost:5190/?app enseña la app con un móvil inventado. Con `&no` rechaza el permiso, con `&sin` no hay Health Connect, con `&viejo` no cuenta pasos y con `&roto` falla la lectura.
- **En un Android:** este PC no puede ejecutar un emulador porque tiene apagada la virtualización en la BIOS. Al subir la rama `android`, la acción «Probar la app de Android» recorre la app en emuladores de Android 13, 14, 16 y 17, unos de día y otros de noche (`scripts/android-test.mjs`). También comprueba que la app no se cierra sola en ningún momento. Tarda unos nueve minutos y deja el resultado y las capturas en ramas `prueba-<número>-<versión>`:

```sh
git push origin main:android
git fetch origin "refs/heads/prueba-*:refs/remotes/origin/prueba-*"
```

Las ramas de prueba se borran después de mirarlas.

## La verificación de Google

Google está empezando a exigir que quien hace una app se registre, también si se reparte fuera de su tienda. Afecta primero a unos pocos países y se irá ampliando durante 2027. Una app sin registrar se seguirá pudiendo instalar, pero con más pasos: activar el modo de desarrollador, confirmarlo, reiniciar y esperar un día.

Para grupos pequeños hay una cuenta gratuita de distribución limitada, de hasta 50 móviles. Solo la puede crear el usuario, con su cuenta de Google. Ahí se registran el nombre interno de la app y la huella de la clave, y cada móvil se autoriza con un enlace o un código QR.

- [Qué cambia y cuándo](https://developer.android.com/developer-verification)
- [Cuenta de distribución limitada](https://developer.android.com/developer-verification/guides/limited-distribution)
- [Preguntas frecuentes](https://developer.android.com/developer-verification/guides/faq)
