# Instrucciones para Claude

App personal para el usuario y sus amigos: pasos reales convertidos en avance de la Comarca a Mordor. Es una web en GitHub Pages y una app de Android con el mismo código. Responde en español.

La memoria del proyecto son los archivos de `docs/`. Este repositorio es la fuente de verdad: lo que no esté aquí no lo sabrá la siguiente sesión.

## Al empezar una sesión

1. Ejecuta `git status`. Si hay cambios sin confirmar, averigua qué son antes de seguir; no los descartes.
2. Ejecuta `git pull --ff-only`. Si falla porque las ramas han divergido, no fuerces nada: revisa las diferencias e intégralas.
3. Lee `docs/ESTADO.md`, `docs/PROYECTO.md` y `docs/DECISIONES.md`.

## Al terminar cada bloque de trabajo

1. Actualiza `docs/ESTADO.md`: qué se ha hecho, qué falta y qué toca ahora.
2. Si se ha tomado una decisión, añádela a `docs/DECISIONES.md` con su motivo.
3. Si ha cambiado el objetivo o el alcance, actualiza `docs/PROYECTO.md`.
4. Haz commit del trabajo y de las notas juntos, y `git push`.
5. Comprueba con `git status -sb` que no queda nada por subir. Si el push falla, díselo al usuario.
6. La subida publica la web: comprueba que la acción «Publicar la web» termina bien.
7. La app no se publica sola. Si el cambio tiene que llegar a los móviles, sube el número de versión y publícala.

## Reglas

- El repositorio y la web son públicos: no subas datos personales, correos, contraseñas, claves de firma, tokens ni datos reales de pasos o salud.
- La clave de la app está en la carpeta `Walk Of The Rings - clave`, al lado de esta. No la muevas, no la subas y no enseñes su contraseña.
- No cambies el nombre interno de la app (`io.github.jorgepove.walkoftherings`) ni el formato de los datos guardados sin leer también el anterior: la gente actualiza con el viaje empezado.
- No uses `git push --force`.
- La identidad de git de esta copia es local y usa el correo `noreply` de GitHub. En una copia nueva hay que volver a configurarla.
- Arte y textos originales: nada copiado de las películas, los libros u otras apps.
- Los textos de la app tutean y no presuponen el género de quien camina.

## Comandos

- `npm run dev`: http://localhost:5190
- `npm test`, `npm run typecheck`, `npm run build`
- `npm run apk`: genera la app de Android, firmada
- `npm run publicar -- "Qué hay de nuevo"`: publica la versión de `package.json`. Cómo funciona, en `docs/ANDROID.md`

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/domain/` | Reglas del viaje, sin interfaz: ruta, pasos del móvil y a mano, pasos a km, llegadas, sucesos, historia, calendario de la Comunidad, puntos del mapa, logros, estadísticas. Con tests |
| `src/data/` | Guardado local, lectura de pasos, enlaces para compartir, modo de prueba y el enganche para el mapa común |
| `src/scene/` | Paisaje, plantas, luz, caminante y los dos mapas, dibujados en Canvas |
| `src/ui/` | Piezas de interfaz |
| `src/screens/` | Pantallas |
| `src/styles/` | Colores y estilos, claro y oscuro |
| `android/` | La app de Android: lo que una web no puede hacer |
| `scripts/` | Generar, publicar y probar la app de Android |

## Para probar

- En Ajustes, «Explorar el camino» recorre las etapas a cualquier hora y con cualquier tiempo, sin tocar los datos.
- `/lab.html?etapas=hills,ash&horas=8,13,23` (solo en desarrollo) pinta varios paisajes a la vez. También admite `w`, `h`, `cols`, `km` y `tiempo`.
- `/lab.html?mapa=x,y,zoom&w=&h=` pinta un trozo del mapa de la Tierra Media, en millas desde Hobbiton. Con `noche=1`, de noche; con `limpio`, sin la ruta.
- En el modo de prueba, la pantalla Camino tiene botones para saltar de suceso en suceso.
- `/?app` (solo en desarrollo) enseña la app de Android en el navegador, con un móvil inventado.
- Para probar en Android de verdad, sube la rama `android`: GitHub recorre la app en emuladores. Los pasos, en `docs/ANDROID.md`.
- Los dibujos usan azar determinista (`hash`): el mismo kilómetro se ve siempre igual. Si cambias una semilla, cambia el paisaje entero.
