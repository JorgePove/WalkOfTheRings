# Instrucciones para Claude

App Android personal: pasos reales convertidos en avance de la Comarca a Mordor. Responde en español.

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

## Reglas

- El repositorio es público: no subas datos personales, correos, contraseñas, claves de firma, tokens ni datos reales de pasos o salud.
- No uses `git push --force`.
- No empieces a desarrollar la app hasta que el usuario lo pida.
- La identidad de git de esta copia es local y usa el correo `noreply` de GitHub. En una copia nueva hay que volver a configurarla.
