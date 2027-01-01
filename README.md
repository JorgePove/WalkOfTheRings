# Walk Of The Rings

Convierte los pasos de cada día en un viaje a pie de 2.863 km, de Hobbiton al Monte del Destino. Es de uso personal, para su autor y sus amigos.

- **App para Android:** [descargar la última versión](https://github.com/JorgePove/WalkOfTheRings/releases/latest/download/walk-of-the-rings.apk). Cuenta los pasos sola, con Health Connect ([cómo se instala](docs/ANDROID.md#instalarla-en-un-móvil)).
- **Web:** https://jorgepove.github.io/WalkOfTheRings/. Los pasos se anotan a mano.

## Desarrollo

Hace falta Node 22.12 o posterior.

```sh
npm install
npm run dev      # http://localhost:5190
npm test
npm run build    # comprueba los tipos y compila en dist/
npm run apk      # genera la app de Android, firmada
npm run publicar -- "Qué hay de nuevo"
```

Cada subida a `main` ejecuta los tests, compila y publica la web ([deploy.yml](.github/workflows/deploy.yml)). Para la app de Android hacen falta más herramientas y la clave: está todo en [docs/ANDROID.md](docs/ANDROID.md).

## Qué hay aquí

| Archivo | Contenido |
| --- | --- |
| [docs/PROYECTO.md](docs/PROYECTO.md) | Objetivo, alcance y preguntas abiertas |
| [docs/ESTADO.md](docs/ESTADO.md) | En qué punto está el proyecto y qué toca ahora |
| [docs/DECISIONES.md](docs/DECISIONES.md) | Decisiones tomadas y su motivo |
| [docs/RUTA.md](docs/RUTA.md) | De dónde salen las distancias, las fechas y los sucesos |
| [docs/ANDROID.md](docs/ANDROID.md) | La app de Android: instalar, publicar, firmar y probar |
| [docs/IDEAS.md](docs/IDEAS.md) | Ideas para más adelante |
| [CLAUDE.md](CLAUDE.md) | Instrucciones para Claude, incluida la sincronización con GitHub |

## Créditos

Proyecto de aficionados, sin relación con los titulares de *El Señor de los Anillos*. Las ilustraciones, el mapa y los textos son originales.

Los títulos usan Ringbearer, de Pete Klassen: solo para uso privado y gratuito, sin modificarla. Sus archivos originales, con la licencia, están en [public/fonts/ringbearer](public/fonts/ringbearer/readme.html).

El resto de la letra es [Alegreya y Alegreya Sans](https://github.com/huertatipografica/Alegreya), de Juan Pablo del Peral (Huerta Tipográfica), con licencia SIL OFL 1.1. Iconos de [Lucide](https://lucide.dev), con licencia ISC.
