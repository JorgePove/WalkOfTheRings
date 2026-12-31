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

## Fechas

Las películas no dan fechas, así que se usan las de los libros (Apéndice B). El día 1 es el 23 de septiembre. En ese calendario todos los meses tienen 30 días, y entre diciembre y enero hay dos días sueltos.

| Fecha | Día | Dónde está Frodo | Km |
| --- | ---: | --- | ---: |
| 23 de septiembre | 1 | Sale de Hobbiton | 0 |
| 25 de septiembre | 3 | Gamoburgo | 115 |
| 29 de septiembre | 7 | Bree | 215 |
| 6 de octubre | 14 | Cima de los Vientos | 385 |
| 18 de octubre | 26 | Lo encuentran: Glorfindel en los libros, Arwen en las películas | 652 |
| 20 de octubre | 28 | Vado del Bruinen y Rivendel | 735 |
| 25 de diciembre | 93 | Sale de Rivendel | 735 |
| 12 de enero | 112 | Caradhras | 1.232 |
| 13 de enero | 113 | Puerta de Moria | 1.285 |
| 15 de enero | 115 | Puente de Khazad-dûm | 1.342 |
| 17 de enero | 117 | Lothlórien, un mes | 1.480 |
| 26 de febrero | 156 | Amon Hen: la Comunidad se rompe | 2.105 |
| 29 de febrero | 159 | Gollum | 2.225 |
| 2 de marzo | 162 | Ciénaga de los Muertos | 2.360 |
| 5 de marzo | 165 | Puerta Negra | 2.418 |
| 10 de marzo | 170 | Encrucijada y Minas Morgul | 2.640 |
| 12 de marzo | 172 | Túnel de Ella-Laraña | 2.667 |
| 25 de marzo | 185 | Monte del Destino | 2.863 |

Entre dos fechas, Frodo avanza a ritmo constante. La tabla completa está en `FRODO_KM`, en [`src/domain/fellowship.ts`](../src/domain/fellowship.ts).

## Sucesos y personajes

- Los 55 sucesos ([`src/domain/story.ts`](../src/domain/story.ts)) siguen el orden de las películas, con resúmenes propios. Uno, el del Bosque Viejo, cuenta lo que ellas se saltan.
- El kilómetro de un suceso que pasa en un lugar conocido es el de ese lugar. Los demás se han colocado a mano entre dos lugares conocidos: son aproximados.
- Los 15 que pasan lejos de Frodo están en el kilómetro por el que él iba más o menos entonces.
- Desde Amon Hen, las tablas de distancias publicadas usan otra escala. Los sucesos se han ajustado a las etapas de la app.
- El camino propio de cada personaje sale de la historia y del mapa, no de una medida. El de Gandalf y Boromir antes de Rivendel es el menos seguro.

## El mapa de la Tierra Media

Se mide en millas desde Hobbiton, hacia el este y hacia el sur. Los sitios están en [`src/domain/atlas.ts`](../src/domain/atlas.ts), colocados a mano de forma aproximada. No se ha calcado ni descargado ningún mapa.

Fuentes de las fechas y los sucesos, consultadas el 2026-12-31:

- https://valarguild.org/tolkien/encyc/events/timeline/Great_Years.htm (fechas)
- https://lord-of-the-steps.ru/en/blog/frodos-route y https://mizkit.com/walk-to-rivendell/ (kilómetros)
- https://leepeacock2010.blogspot.com/2016/01/walk-to-mordor-update-read-rivendell.html?m=1 (hasta Rivendel)
- https://leepeacock2010.blogspot.com/2017/11/walk-to-mordor-update-1540-miles-down.html (desde el Anduin hasta Ithilien)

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
