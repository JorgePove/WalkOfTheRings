# Estado

_Última actualización: 2026-12-31_

**Fase:** primera versión web, en https://jorgepove.github.io/WalkOfTheRings/. Todavía sin APK y sin mapa común.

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

## Limitaciones actuales

- Los pasos se escriben a mano: una web no puede leer el podómetro ni Health Connect.
- Los datos están solo en el navegador de cada persona. No hay cuentas ni servidor.
- El mapa enseña a una sola persona.
- Hace falta conexión para abrir la web. En la APK los archivos irán dentro.
- Solo se ha probado en el navegador de escritorio, simulando móvil, tableta y escritorio. Falta un móvil real.

## Ahora toca

1. Probar la web en los móviles y apuntar qué cambiar.
2. Mapa común: elegir servicio online y crear la cuenta (lo hace el usuario). El punto de enganche está en `src/data/sources.ts` (`CompanyService`).
3. APK con Capacitor y lectura de pasos con Health Connect (`StepSource` en el mismo archivo). En este PC faltan Android Studio, el SDK y un JDK moderno: solo hay Java 8.

## Bloqueos

- Ninguno. El punto 2 necesita una cuenta creada por el usuario.
