# Decisiones

La más reciente, arriba. Si una decisión se cambia, se añade otra que la sustituye en lugar de borrarla.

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
