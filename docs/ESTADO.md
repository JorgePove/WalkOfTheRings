# Estado

_Última actualización: 2027-01-01_

**Fase:** primera versión de la app de Android, la 1.0.0, que cuenta los pasos sola. La web sigue en https://jorgepove.github.io/WalkOfTheRings/ con el mismo contenido y los pasos a mano. Los amigos se ven con enlaces, no en directo.

## Hecho

- 2026-12-31: carpeta del proyecto creada y conectada a GitHub, con las notas y las reglas de sincronización.
- 2026-12-31: estructura de la web.
  - Bienvenida: nombre, altura y color de capa.
  - **Camino:** paisaje animado de las 15 etapas con sol, luna, hora, tiempo y paseo al sumar pasos; ficha al llegar a cada lugar.
  - **Mapa:** todo el sendero en vertical, con los 63 lugares.
  - **Diario:** lugares, 58 sucesos posibles y notas propias.
  - **Retos:** semana, reto que cambia cada lunes, racha y 20 logros.
  - **Datos:** tronco con un anillo por semana, gráfico por días, semanas o meses, tabla y llegada estimada.
  - **Ajustes:** meta, altura, zancada, fecha de inicio, copia de seguridad, borrado y modo de prueba.
  - Tema claro y oscuro según el móvil.
- 2026-12-31: GitHub Pages activado con GitHub Actions como origen. Cada subida a `main` publica la web.
- 2026-12-31: segunda ronda, con las notas del usuario.
  - Letra Ringbearer en el título de la app, los títulos de pantalla, los lugares y los sucesos.
  - **Mapa de la Tierra Media:** dibujo propio que se arrastra y se amplía, en claro y en oscuro, con la ruta punteada, los lugares y los sucesos. Se alterna con el sendero.
  - **Quién va por dónde:** tú, tus amigos y los nueve de la Comunidad (Frodo y Sam van juntos), con ficha, camino recorrido y dos formas de comparar.
  - **55 sucesos de la historia**, con lámina, personajes y fecha. Salen al pasar, quedan en el diario y se ven en los dos mapas.
  - **Compañía:** compartir la posición con un enlace, añadir la de otras personas y quitarlas.
  - Frodo y los amigos también salen en el sendero, y Datos compara tu ritmo con el de Frodo.
  - El modo de prueba salta de suceso en suceso.
  - Lista de [ideas](IDEAS.md).
- 2027-01-01: app de Android. Todo lo técnico está en [ANDROID.md](ANDROID.md).
  - **Pasos automáticos** de Health Connect, sumados a los que se añaden a mano. Se leen al abrir la app, al volver a ella y cada minuto.
  - Permiso explicado en la bienvenida, y avisos en Camino y en Ajustes si falta, se quita o falla la lectura.
  - El viaje empezado en la web se sigue en la app con una copia, también desde la bienvenida.
  - Cada cambio se guarda al momento en un archivo de la app: no se pierde nada aunque se cierre justo después.
  - Compartir con el menú de Android, guardar y recuperar archivos, botón Atrás, barra de estado, icono y pantalla de inicio propios.
  - Las invitaciones se abren en la web y pasan a la app con un botón.
  - Aviso dentro de la app cuando hay una versión nueva.
  - `npm run apk` y `npm run publicar` generan, firman y publican la app.
  - La acción «Probar la app de Android» la recorre en emuladores de Android 13, 14, 16 y 17.

## Limitaciones actuales

- **Sin probar en un móvil real.** En el emulador se ha comprobado la lectura con pasos inventados. Como no tiene contador, falta ver que el móvil cuenta por sí mismo; Health Connect sí anuncia que empezará a hacerlo al dar el permiso.
- Con la app cerrada no se leen los pasos. No se pierden: se leen al abrirla.
- Los datos están solo en el dispositivo de cada persona. No hay cuentas ni servidor.
- Las posiciones de los amigos son las del último enlace que mandaron.
- Los kilómetros de los sucesos y el camino de cada personaje son aproximados ([RUTA.md](RUTA.md)).
- La web necesita conexión para abrirse. La app no.
- No hay versión para iPhone.

## Ahora toca

1. Instalar la app en los móviles y comprobar que los pasos suben solos. Apuntar qué cambiar.
2. Mapa común en directo: elegir servicio online y crear la cuenta (lo hace el usuario). El punto de enganche está en `src/data/sources.ts` (`CompanyService`).
3. Elegir qué más se hace de [IDEAS.md](IDEAS.md).
4. Durante 2027, decidir si se registra la app en Google ([ANDROID.md](ANDROID.md)).

## Bloqueos

- Ninguno. Los puntos 2 y 4 necesitan cuentas creadas por el usuario.
