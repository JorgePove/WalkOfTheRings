# La ruta

2.863 km en 15 etapas. Los datos están en [`src/domain/route.ts`](../src/domain/route.ts).

## Distancias

No hay una medida oficial. Quien la calcula se basa en los mapas y las fechas de los libros, y los totales publicados van de unos 2.170 a unos 2.960 km (de 1.350 a 1.841 millas). Se usa la cifra más repetida, 1.779 millas:

| Tramo | Millas | Km acumulados |
| --- | ---: | ---: |
| Hobbiton a Rivendel | 458 | 737 |
| Rivendel a Lothlórien | 462 | 1.481 |
| Lothlórien a la zona de Rauros | 389 | 2.107 |
| De allí al Monte del Destino | 470 | 2.863 |

Los lugares intermedios salen de una tabla en kilómetros que coincide con esos cuatro tramos, con pocos kilómetros de diferencia por el redondeo.

| Lugar | Km |
| --- | ---: |
| Hobbiton | 0 |
| Gamoburgo | 115 |
| Bree | 215 |
| Cima de los Vientos | 385 |
| Rivendel | 735 |
| Moria | 1.285 |
| Lothlórien | 1.480 |
| Amon Hen | 2.105 |
| Ciénaga de los Muertos | 2.360 |
| Minas Morgul | 2.640 |
| Cirith Ungol | 2.675 |
| Monte del Destino | 2.863 |

Fuentes, consultadas el 2026-12-31:

- https://mizkit.com/walk-to-rivendell/ (los cuatro tramos)
- https://lord-of-the-steps.ru/en/blog/frodos-route (los lugares intermedios)
- https://dangermouse.net/blog/?p=838 (comparación de totales)

## Lo que es invento propio

- El reparto en 15 etapas y sus nombres. Los límites en los km 1.130, 1.350, 1.800, 2.290 y 2.430 son aproximaciones para que cada paisaje dure lo suyo.
- Los 51 puntos de paso (`waypoint`) y todos los textos.

| Etapa | Desde | Hasta |
| --- | ---: | ---: |
| 1. Colinas verdes | 0 | 115 |
| 2. Espesura y niebla | 115 | 215 |
| 3. Los páramos | 215 | 385 |
| 4. Pinares y barrancos | 385 | 735 |
| 5. Tierra de acebos | 735 | 1.130 |
| 6. El paso helado | 1.130 | 1.285 |
| 7. Las salas profundas | 1.285 | 1.350 |
| 8. El bosque dorado | 1.350 | 1.480 |
| 9. Orillas del gran río | 1.480 | 1.800 |
| 10. Cañones y rápidos | 1.800 | 2.105 |
| 11. Laberinto de roca | 2.105 | 2.290 |
| 12. Las ciénagas | 2.290 | 2.430 |
| 13. El jardín salvaje | 2.430 | 2.640 |
| 14. La escalera oscura | 2.640 | 2.675 |
| 15. La llanura de ceniza | 2.675 | 2.863 |
