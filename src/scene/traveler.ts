import type { Ctx } from './flora';

export interface TravelerPaint {
  cloak: string;
  cloakLight: string;
  cloakShade: string;
  leather: string;
  leatherShade: string;
  inside: string;
  scarf: string;
  wood: string;
  lamp: string;
  lampAmount: number;
}

/**
 * Caminante con capa, mochila y farol. Mira hacia la derecha y pisa en (x, y).
 * `phase` avanza con los pasos; `stride` va de 0 (quieto) a 1 (andando).
 */
export function drawTraveler(ctx: Ctx, x: number, y: number, h: number, phase: number, stride: number, time: number, p: TravelerPaint) {
  const k = h / 100;
  const swing = Math.sin(phase) * stride;
  const bob = Math.abs(Math.cos(phase)) * 2.4 * stride + Math.sin(time * 1.6) * 0.5 * (1 - stride);
  const sway = Math.sin(phase * 2) * 2 * stride + Math.sin(time * 1.1) * 1.2;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = 'rgba(10,14,24,0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 26, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const leg = (dir: number, color: string) => {
    const footX = dir * swing * 13 + dir * 3 * (1 - stride);
    const lift = Math.max(0, dir * Math.cos(phase)) * 6 * stride;
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(dir * 2, -30 - bob);
    ctx.quadraticCurveTo(footX * 0.5 + 3, -17 - lift, footX, -5 - lift);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(footX + 3, -3 - lift, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  leg(-1, p.leatherShade);
  leg(1, p.leather);

  ctx.translate(0, -bob);

  // Mochila con la manta enrollada.
  ctx.fillStyle = p.leatherShade;
  ctx.beginPath();
  ctx.roundRect(-29, -72, 20, 31, 7);
  ctx.fill();
  ctx.fillStyle = p.leather;
  ctx.beginPath();
  ctx.roundRect(-28, -71, 16, 14, 5);
  ctx.fill();
  ctx.fillStyle = p.scarf;
  ctx.beginPath();
  ctx.roundRect(-31, -82, 24, 11, 5.5);
  ctx.fill();
  ctx.strokeStyle = p.leatherShade;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-24, -82);
  ctx.lineTo(-24, -71);
  ctx.moveTo(-14, -82);
  ctx.lineTo(-14, -71);
  ctx.stroke();

  // Bastón con el farol colgado.
  const tilt = swing * 3.5;
  const handX = 21 + tilt * 0.7;
  ctx.strokeStyle = p.wood;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(25 - tilt * 1.6, bob);
  ctx.lineTo(23 + tilt, -98);
  ctx.quadraticCurveTo(25 + tilt, -106, 33 + tilt, -103);
  ctx.stroke();
  const lampX = 33 + tilt + Math.sin(time * 1.9 + phase) * (0.7 + stride * 1.6);
  if (p.lampAmount > 0.03) {
    const glow = ctx.createRadialGradient(lampX, -90, 0, lampX, -90, 150);
    glow.addColorStop(0, `rgba(255,205,120,${0.62 * p.lampAmount})`);
    glow.addColorStop(0.3, `rgba(255,170,80,${0.24 * p.lampAmount})`);
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 150, -240, 300, 300);
    ctx.restore();
  }
  ctx.strokeStyle = p.leatherShade;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(33 + tilt, -103);
  ctx.lineTo(lampX, -97);
  ctx.stroke();
  ctx.fillStyle = p.leatherShade;
  ctx.beginPath();
  ctx.roundRect(lampX - 5.5, -98, 11, 15, 2.5);
  ctx.fill();
  ctx.fillStyle = p.lamp;
  ctx.globalAlpha = 0.45 + 0.55 * p.lampAmount;
  ctx.beginPath();
  ctx.roundRect(lampX - 3.4, -95, 6.8, 9.5, 1.6);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Capa.
  ctx.fillStyle = p.cloak;
  ctx.beginPath();
  ctx.moveTo(-9, -79);
  ctx.bezierCurveTo(-19, -66, -20 - sway * 0.6, -42, -23 - sway * 1.6 - stride * 3, -17);
  ctx.quadraticCurveTo(-14 - sway, -13, -7 - sway * 0.5, -16);
  ctx.quadraticCurveTo(1, -12.5, 7, -15.5);
  ctx.quadraticCurveTo(13, -13, 17 + sway * 0.4, -18);
  ctx.bezierCurveTo(18, -42, 17, -64, 9, -78);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.cloakLight;
  ctx.beginPath();
  ctx.moveTo(6, -77);
  ctx.bezierCurveTo(10, -58, 9, -36, 9, -15);
  ctx.quadraticCurveTo(13, -13, 17 + sway * 0.4, -18);
  ctx.bezierCurveTo(18, -42, 17, -64, 9, -78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = p.cloakShade;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -62);
  ctx.quadraticCurveTo(-11, -40, -13 - sway, -20);
  ctx.moveTo(-1, -56);
  ctx.quadraticCurveTo(-1, -36, -2 - sway * 0.4, -19);
  ctx.stroke();

  // Brazo y mano.
  ctx.strokeStyle = p.cloakShade;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(4, -66);
  ctx.quadraticCurveTo(10, -53, handX - 4, -55);
  ctx.stroke();
  ctx.fillStyle = p.leather;
  ctx.beginPath();
  ctx.arc(handX, -56, 4.4, 0, Math.PI * 2);
  ctx.fill();

  // Bufanda y capucha.
  ctx.fillStyle = p.scarf;
  ctx.beginPath();
  ctx.ellipse(2, -77, 12.5, 5.6, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.cloak;
  ctx.beginPath();
  ctx.moveTo(-9, -77);
  ctx.bezierCurveTo(-17, -88, -15, -100, -20, -106);
  ctx.bezierCurveTo(-8, -110, 6, -109, 12, -99);
  ctx.bezierCurveTo(16, -92, 15, -83, 10, -77);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.inside;
  ctx.beginPath();
  ctx.ellipse(7.5, -89.5, 6.6, 9.4, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.cloakLight;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(7.5, -89.5, 7.6, 10.4, 0.12, -Math.PI * 0.62, Math.PI * 0.42);
  ctx.stroke();

  ctx.restore();
}
