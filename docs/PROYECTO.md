# Proyecto

## Objetivo

Una app para el usuario y sus amigos que convierte sus pasos en avance por el camino de la Comarca a Mordor. La referencia son apps como Fantasy Hike o Walk to Mordor, con más funciones, mejores gráficos y una experiencia más cuidada.

## Alcance confirmado por el usuario

- Uso personal: el usuario y sus amigos, en móviles con Android 14 o posterior.
- Una web para probar y una app de Android que lee los pasos sola. La app se reparte con un enlace público.
- **Mapa común:** cada persona avanza con sus propios pasos y todas se ven en el mismo sendero. No se suman los pasos del grupo.
- **Estilo:** paisajes ilustrados por capas, uno por etapa, con la luz de la hora real, y un mapa completo aparte.
- **Distancia real:** 2.863 km para todo el mundo.
- **Funciones:** diario de viaje, retos y logros, estadísticas completas y sucesos en el camino.
- **Dos mapas:** el sendero en vertical y la Tierra Media entera, con la ruta punteada que siguió Frodo. Se alterna entre los dos.
- **Quién sale en el mapa:** tu caminante, los amigos y familiares con los que compartes el viaje y los personajes de la Comunidad, para comparar el avance.
- **La historia:** al pasar por ciertos puntos, la app cuenta lo que ocurre allí: Bree, el primer Nazgûl, Arwen después de la Cima de los Vientos y demás. El usuario piensa en las películas.
- **Letra:** Ringbearer, elegida por el usuario, en el título de la app y en los títulos importantes.

## Cómo funciona

- En la app, los pasos salen de Health Connect y se pueden añadir a mano los que se dan sin el móvil. En la web se escriben a mano ([ANDROID.md](ANDROID.md)).
- Los pasos se pasan a kilómetros con la zancada: medida por la persona o estimada con su altura (altura × 0,414).
- Cuentan los pasos desde el día de inicio del viaje.
- La ruta tiene 15 etapas y 63 lugares ([RUTA.md](RUTA.md)). Los lugares conocidos se ven desde el principio; los inventados se descubren al llegar.
- Hay dos clases de sucesos y ninguna cambia los kilómetros:
  - 55 **de la historia**, siempre en el mismo kilómetro. 15 cuentan lo que pasa en otro sitio mientras Frodo va por ahí.
  - Los **de ambiente**, repartidos al azar: cada persona tiene los suyos.
- Después de andar, la app enseña uno a uno los lugares y sucesos nuevos. Todos quedan en el diario.
- La Comunidad se compara de dos formas: por dónde iba **en su mismo día** de viaje, o por dónde iba **cuando Frodo pasó por este punto**.
- El viaje se comparte con un enlace que lleva nombre, color de capa, kilómetro y fecha. La posición no se actualiza sola: hace falta otro enlace.

## Lo que no se copia

Los nombres de lugares y personajes, las fechas y las distancias aproximadas son los conocidos, y los sucesos resumen la historia con palabras propias. Todo lo demás es original: ilustraciones, mapa, retratos, textos, caminante, etapas, pantallas e icono. No se usan imágenes, diálogos ni música de las películas o los libros, ni el parecido de sus actores, ni mapas publicados, ni pantallas de otras apps.

La letra Ringbearer es de Pete Klassen y tiene [condiciones](DECISIONES.md): solo vale mientras la app sea personal y gratuita.

## Preguntas abiertas

- Qué ideas de [IDEAS.md](IDEAS.md) se hacen, y en qué orden.
- Qué servicio online guarda el mapa común. Hace falta una cuenta a nombre del usuario.
- Qué ve cada persona de las demás: solo su posición o también sus pasos diarios.
- Si el usuario registra la app en Google con la cuenta gratuita para grupos pequeños ([ANDROID.md](ANDROID.md)).
