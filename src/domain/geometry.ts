/** Punto del mapa: x hacia el este e y hacia el sur. */
export type Point = readonly [x: number, y: number];

export const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Curva suave que pasa por todos los puntos (Catmull-Rom), con `steps` trozos por tramo. */
export function curve(points: readonly Point[], steps = 8): Point[] {
  if (points.length < 3) return [...points];
  const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  const result: Point[] = [points[0]];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      const axis = (n: 0 | 1) =>
        0.5 * (2 * p1[n] + (p2[n] - p0[n]) * t + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t ** 2 + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t ** 3);
      result.push([axis(0), axis(1)]);
    }
  }
  return result;
}

/** Punto a una fracción (0 a 1) de la longitud de una línea. */
export function pointAlong(line: readonly Point[], fraction: number): Point {
  const total = line.slice(1).reduce((sum, p, i) => sum + distance(line[i], p), 0);
  let left = total * Math.min(1, Math.max(0, fraction));
  for (let i = 1; i < line.length; i += 1) {
    const length = distance(line[i - 1], line[i]);
    if (left <= length && length > 0) {
      const t = left / length;
      return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t];
    }
    left -= length;
  }
  return line[line.length - 1];
}
