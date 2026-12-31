const ruler = document.createElement('canvas').getContext('2d')!;

/** Ancho en píxeles de un texto con una letra. */
export function textWidth(text: string, font: string): number {
  ruler.font = font;
  return ruler.measureText(text).width;
}

export const SANS = '"Alegreya Sans", system-ui, sans-serif';
export const TITLE = 'Ringbearer, "Alegreya Variable", serif';
