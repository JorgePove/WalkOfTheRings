# Decisiones

La más reciente, arriba. Si una decisión se cambia, se añade otra que la sustituye en lugar de borrarla.

## 2027-01-01: La app se reparte con un enlace público de GitHub

Elegido por el usuario. Cada versión es una «release» del repositorio y el enlace lleva siempre a la última. Es un toque desde la web, cualquiera con el enlace puede descargarla y la app avisa cuando hay otra más nueva. Todos tienen Android 14 o posterior.

Google quiere que quien hace apps se registre, también fuera de su tienda. De momento no afecta aquí; las opciones están en [ANDROID.md](ANDROID.md).

## 2027-01-01: La clave de la app solo está en el PC del usuario

El usuario autorizó crearla con esa condición. Por eso la app se genera y se firma en su PC, y GitHub solo comprueba la firma y publica. La clave está en una carpeta al lado de la del proyecto: no dentro, para que nunca se suba, ni en `D:\Android`, que se puede borrar.

## 2027-01-01: Los pasos salen de Health Connect, y lo escrito a mano se suma

- Se guardan aparte los que cuenta el móvil y los que se escriben. El total del día es la suma, así que se puede añadir lo andado sin el móvil encima.
- Un total escrito antes de conectar el móvil no se suma: serían los mismos pasos dos veces. Vale el mayor.
- El día en que se da el permiso, lo escrito hasta entonces sí se suma, porque el móvil empieza a contar en ese momento.
- Si se quita el permiso o se cambia de móvil, cada día conserva su total.
- Si se deniega el permiso, el botón abre Health Connect, sin ir directo a los permisos de la app: esa pantalla solo la puede abrir el sistema, e intentarlo cierra la app.
- La app solo pide permiso para leer pasos. Hay un complemento oficial de Capacitor para esto, pero pide muchos más datos de salud; el código propio son unas cien líneas (`StepsPlugin.kt`).

_Elegido por Claude; se puede cambiar._

## 2027-01-01: En la app, el viaje se guarda en un archivo propio

Lo que guarda una página tarda unos segundos en llegar al disco. En las pruebas, al cerrar la app justo después de añadir pasos, se perdían. Ahora cada cambio se escribe al momento en un archivo de la app (`TripFile.kt`), con el mismo contenido que una copia de seguridad. La web sigue usando el almacenamiento del navegador. _Elegido por Claude; se puede cambiar._

## 2027-01-01: La app de Android es la misma web, dentro de Capacitor

Una sola base de código: lo que se cambia en la web llega a la app. El código propio de Android se limita a lo que una web no puede hacer: leer pasos, compartir, guardar archivos y recibir enlaces. La app lleva todo dentro y funciona sin conexión. _Elegido por Claude; se puede cambiar._

## 2027-01-01: La app se prueba en emuladores de GitHub

El PC del usuario tiene apagada la virtualización en la BIOS y no puede ejecutar un emulador. La acción «Probar la app de Android» recorre la app entera en cuatro versiones de Android cada vez que se sube la rama `android`. No sustituye a un móvil real, sobre todo para el contador de pasos. _Elegido por Claude; se puede cambiar._

## 2026-12-31: La letra de los títulos es Ringbearer, con sus condiciones

El usuario la eligió y mandó el archivo. Su licencia (Pete Klassen, 2002) solo permite un uso privado y gratuito, sin modificarla. Para repartirla hay que incluir todos los archivos originales.

- Los nueve archivos originales están en `public/fonts/ringbearer/`, sin tocar ni convertir.
- El autor sale en Ajustes y en el README.
- Si la app dejara de ser personal o gratuita, habría que cambiarla. Se usa en `--title` (`src/styles/base.css`), en `TITLE` (`src/ui/measure.ts`) y en la rosa de los vientos (`src/scene/worldmap.ts`).

## 2026-12-31: El mapa de la Tierra Media es un dibujo propio

El usuario preguntó si hacía falta que pasara una imagen. No: los mapas conocidos tienen derechos de autor, y la web y el repositorio son públicos. Está dibujado con código (`src/scene/worldart.ts` y `worldmap.ts`), así que se amplía sin perder nitidez, pesa poco y tiene versión clara y oscura. La posición de cada sitio es aproximada. _Elegido por Claude; se puede cambiar._

## 2026-12-31: Los sucesos son los de las películas; las fechas, las de los libros

El usuario habla de las películas: Arwen después de la Cima de los Vientos solo pasa en ellas. Pero las películas no dan fechas, y para comparar el avance hacen falta. Se usa el calendario del Apéndice B: el día 1 es el 23 de septiembre y el Anillo se destruye el día 185, el 25 de marzo. _Elegido por Claude; se puede cambiar._

## 2026-12-31: La Comunidad se compara de dos formas

- **El mismo día:** dónde estaba cada personaje en su día 42 si tú vas por tu día 42. Dice si vas más deprisa que ellos.
- **En este mismo punto:** dónde estaba cada cual cuando Frodo pasó por tu kilómetro. Dice en qué momento de la historia estás.

_Elegido por Claude; se puede cambiar._

## 2026-12-31: Los amigos se añaden con un enlace, hasta que haya servicio online

El enlace lleva un identificador al azar, el nombre, el color de la capa, el kilómetro y la fecha. Va detrás de `#`, así que esos datos no llegan al servidor de la web. No lleva los pasos ni la altura. La pega es que la posición no se actualiza sola. _Elegido por Claude; se puede cambiar._

## 2026-12-31: Los sucesos salen de uno en uno, después de andar

Si se anotan muchos pasos de golpe, los lugares y sucesos nuevos se enseñan en orden y se puede dejar el resto para el diario. Se recuerda el último leído, para no repetirlos. _Elegido por Claude; se puede cambiar._

## 2026-12-31: Pages se publica con GitHub Actions desde `main`

El usuario pidió que la página use `main`. La web hay que compilarla, así que el origen es «GitHub Actions»: cada subida a `main` pasa los tests, compila y publica. Así no hay que subir archivos compilados al repositorio. _Elegido por Claude; se puede cambiar._

## 2026-12-31: Los sucesos no cambian los kilómetros

Son ambiente, no ventaja ni castigo. Con un mapa común, la distancia tiene que significar lo mismo para todo el mundo. _Elegido por Claude; se puede cambiar._

## 2026-12-31: Datos solo en el dispositivo, de momento

Se guardan en el navegador, con copia de seguridad descargable. El mapa común necesitará un servicio online, y para eso la app ya tiene separadas las dos piezas que cambiarán: de dónde salen los pasos y quién más está en el camino (`src/data/sources.ts`). _Elegido por Claude; se puede cambiar._

## 2026-12-31: Vite, React y TypeScript, con el paisaje dibujado en Canvas

- La misma compilación sirve en Pages y dentro de una APK con Capacitor: rutas relativas y navegación con `#`.
- El paisaje es código propio en `src/scene/`, sin imágenes ni motor gráfico: pesa poco, cambia con la hora y no depende de arte ajeno.
- Sin librerías de gráficos ni de estado: las que hay bastan. _Elegido por Claude; se puede cambiar._

## 2026-12-31: Arte y textos originales

Se usan nombres de lugares y distancias aproximadas. Ilustraciones, textos, caminante, etapas, pantallas e icono son propios. El repositorio y la web son públicos, así que nada se copia de las películas, los libros u otras apps. _Elegido por Claude; se puede cambiar._

## 2026-12-31: Mapa común, distancia real y paisajes ilustrados

Elegido por el usuario:

- Cada persona camina con sus propios pasos y todas se ven en el mismo sendero.
- 2.863 km reales, los mismos para todo el mundo.
- Paisajes ilustrados por capas, con un mapa completo aparte.
- Diario, retos y logros, estadísticas y sucesos.

## 2026-12-31: Primero la web, después la APK

El usuario quiere probar en web antes de crear la APK para él y sus amigos.

## 2026-12-31: Primero la estructura, después la app

El usuario quiere tener la carpeta, el repositorio y las notas sincronizados antes de desarrollar.

## 2026-12-31: La memoria del proyecto vive en el repositorio

Las notas de `docs/` se suben junto con el trabajo, para que cualquier sesión pueda continuar desde el último punto. Se trabaja sobre la rama `main` mientras solo haya una persona en el proyecto. _Elegido por Claude; se puede cambiar._
