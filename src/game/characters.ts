type Facing = 'west' | 'east';

const gait = [0, 1, 2, 1, 0, -1, -2, -1];
const ink = '#24202e';
const hair = '#2e2738';
const skin = '#d3a17f';
const jacket = '#ac83c7';

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = '#10121a80';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, size, size * .32, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawAditya(
  ctx: CanvasRenderingContext2D, x: number, y: number, direction: Facing, phase: number, airborne: boolean
) {
  const step = airborne ? 2 : phase < 0 ? 0 : gait[Math.floor(phase) % gait.length];
  const lift = phase < 0 ? 0 : Math.floor(Math.abs(step) / 2);

  shadow(ctx, x, y, 9);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y) - lift * 2);
  ctx.scale(direction === 'west' ? -1 : 1, 1);
  if (phase >= 0 || airborne) ctx.transform(1, 0, -.24, 1, 0, 0);
  const block = (color: string, left: number, top: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(left, top, w, h);
  };

  // Boots and cuffs move in opposition. The near leg is drawn last in profile.
  const leg = (offset: number, swing: number, near: boolean) => {
    const stride = swing;
    const raise = Math.max(0, -swing) + Number(airborne);
    block(near ? '#4c425b' : '#373145', offset, -8, 3, 7 - raise);
    block(ink, offset + stride, -2 - raise, 5, 2);
    block('#918397', offset + stride + 1, -2 - raise, 2, 1);
  };
  leg(-2, -step, false);
  leg(-1, step, true);

  block(ink, -5, -17, 9, 10);
  block(jacket, -4, -16, 7, 8);
  block('#795d99', -4, -16, 2, 8);
  const arm = (left: number, swing: number) => {
    block('#8c679f', left, -15 + swing, 2, 5);
    block(skin, left, -10 + swing, 2, 2);
  };
  arm(-2 - step, airborne ? -3 : Math.trunc(-step / 2));

  block(ink, -4, -25, 8, 9);
  block(skin, -3, -23, 6, 7);
  block(hair, -4, -25, 8, 3);
  block(hair, -3, -26, 5, 2);
  block('#534157', -3, -25, 3, 1);
  block(skin, 3, -21, 2, 2);
  block(ink, 1, -22, 3, 1);
  block('#a77e6e', 1, -18, 2, 1);
  ctx.restore();
}

export function drawChairman(
  ctx: CanvasRenderingContext2D, x: number, y: number, direction: Facing, phase: number, time: number, airborne: boolean
) {
  const step = airborne ? 2 : phase < 0 ? 0 : gait[Math.floor(phase) % gait.length];
  const tail = Math.round(Math.sin(time / 180) * 2);
  const fur = '#222330';
  const stripe = '#666379';
  const highlight = '#454352';

  shadow(ctx, x, y, 7);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(direction === 'west' ? -1 : 1, 1);
  const block = (color: string, left: number, top: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(left, top, w, h);
  };

  block(stripe, -10, -10 + tail, 2, 4);
  block(fur, -9, -7 + tail, 5, 2);
  block(stripe, -5 - step, -3, 2, 4);
  block(stripe, 2 + step, -3, 2, 4);
  block(fur, -6, -7, 11, 6);
  block(stripe, -4, -7, 1, 3);
  block(stripe, -1, -7, 1, 3);
  block(highlight, -4 + step, -2, 2, 3);
  block(highlight, 2 - step, -2, 2, 3);
  block(fur, 3, -11, 6, 6);
  block(fur, 3, -13, 2, 3);
  block(fur, 7, -13, 2, 3);
  block(highlight, 7, -8, 3, 2);
  block('#ffd583', 7, -10, 1, 1);
  ctx.restore();
}

export function drawKatana(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, mirror = 1, charge?: string) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const point = (distance: number, offset: number, shade: string, size = 1) => {
    ctx.fillStyle = shade;
    ctx.fillRect(Math.round(x + dx * distance - dy * offset * mirror),
      Math.round(y + dy * distance + dx * offset * mirror), size, size);
  };
  for (let i = -3; i < 1; i++) point(i, 0, i % 2 ? '#73515e' : '#bd8c72', 2);
  point(-4, 0, '#d2a479');
  for (let i = -1; i <= 1; i++) point(0, i, '#cf9d68', 2);
  for (let i = 2; i <= 11; i++) {
    const curve = Math.round(i * i / 56);
    if (i < 11) point(i, -curve, charge ?? '#d1cad6', 2);
    point(i, -curve + 1, '#fff2db');
  }
}
