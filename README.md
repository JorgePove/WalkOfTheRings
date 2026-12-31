# Walk Of The Rings

Convierte los pasos de cada día en un viaje a pie de 2.863 km, de Hobbiton al Monte del Destino. Es de uso personal, para su autor y sus amigos.

**Web:** https://jorgepove.github.io/WalkOfTheRings/

**Estado:** primera versión web. Los pasos se anotan a mano; la app para Android que los lea sola vendrá después.

## Desarrollo

Hace falta Node 22.12 o posterior.

```sh
npm install
npm run dev      # http://localhost:5190
npm test
npm run build    # comprueba los tipos y compila en dist/
```

Cada subida a `main` ejecuta los tests, compila y publica la web ([deploy.yml](.github/workflows/deploy.yml)).

## Qué hay aquí

| Archivo | Contenido |
| --- | --- |
| [docs/PROYECTO.md](docs/PROYECTO.md) | Objetivo, alcance y preguntas abiertas |
| [docs/ESTADO.md](docs/ESTADO.md) | En qué punto está el proyecto y qué toca ahora |
| [docs/DECISIONES.md](docs/DECISIONES.md) | Decisiones tomadas y su motivo |
| [docs/RUTA.md](docs/RUTA.md) | De dónde salen las distancias y las etapas |
| [CLAUDE.md](CLAUDE.md) | Instrucciones para Claude, incluida la sincronización con GitHub |

## Créditos

Proyecto de aficionados, sin relación con los titulares de *El Señor de los Anillos*. Las ilustraciones y los textos son originales.

Tipografías [Alegreya y Alegreya Sans](https://github.com/huertatipografica/Alegreya), de Juan Pablo del Peral (Huerta Tipográfica), con licencia SIL OFL 1.1. Iconos de [Lucide](https://lucide.dev), con licencia ISC.
