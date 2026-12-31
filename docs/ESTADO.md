# Estado

_Última actualización: 2026-12-31_

**Fase:** segunda versión web, en https://jorgepove.github.io/WalkOfTheRings/, con el mapa de la Tierra Media y la historia. Todavía sin APK. Los amigos se ven con enlaces, no en directo.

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

## Limitaciones actuales

- Los pasos se escriben a mano: una web no puede leer el podómetro ni Health Connect.
- Los datos están solo en el navegador de cada persona. No hay cuentas ni servidor.
- Las posiciones de los amigos son las del último enlace que mandaron.
- Los kilómetros de los sucesos y el camino de cada personaje son aproximados ([RUTA.md](RUTA.md)).
- Hace falta conexión para abrir la web. En la APK los archivos irán dentro.
- Solo se ha probado en el navegador de escritorio, simulando móvil, tableta y escritorio. Falta un móvil real, sobre todo para el gesto de ampliar el mapa con dos dedos.

## Ahora toca

1. Probar en los móviles el mapa, los enlaces y los sucesos, y apuntar qué cambiar.
2. Elegir qué se hace de [IDEAS.md](IDEAS.md). Propuesta de Claude: la APK con pasos automáticos y el mapa común en directo.
3. Mapa común en directo: elegir servicio online y crear la cuenta (lo hace el usuario). El punto de enganche está en `src/data/sources.ts` (`CompanyService`).
4. APK con Capacitor y lectura de pasos con Health Connect (`StepSource` en el mismo archivo). En este PC faltan Android Studio, el SDK y un JDK moderno: solo hay Java 8.

## Bloqueos

- Ninguno. El punto 3 necesita una cuenta creada por el usuario.
