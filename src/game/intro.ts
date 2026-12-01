import { drawAditya, drawKatana } from './characters';
import { view } from './world';

export function drawIntro(ctx: CanvasRenderingContext2D, width: number, slide: number, time: number) {
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  rect('#10111a', 0, 0, width, view.height);
  const scale = Math.min(width / 330, 1);
  ctx.save();
  ctx.translate(Math.round((width - 384 * scale) / 2), Math.round((216 - 216 * scale) / 2));
  ctx.scale(scale, scale);

  const cast = (x: number, y: number, size: number, west = false, armed = false) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    drawAditya(ctx, 0, 0, west ? 'west' : 'east', -1, false);
    if (armed) drawKatana(ctx, 5, -11, -.65);
    ctx.restore();
  };

  if (slide === 0) {
    rect('#292432', 0, 0, 384, 216);
    rect('#524253', 0, 25, 384, 140);
    for (let x = 6; x < 384; x += 26) rect('#4b3c4e', x, 24, 1, 140);
    rect('#332e40', 0, 159, 384, 57);
    rect('#a47d7e', 62, 41, 74, 85);
    rect('#424557', 68, 47, 62, 71);
    rect('#a7a3b1', 79, 53, 38, 6);
    rect('#6d5366', 96, 47, 5, 71);
    rect('#6d5366', 68, 80, 62, 5);
    // Sofa back, seat cushions, arms and exposed feet.
    rect('#342737', 190, 102, 117, 55);
    rect('#815a71', 195, 97, 107, 47);
    rect('#ad7890', 200, 100, 46, 29);
    rect('#ad7890', 251, 100, 46, 29);
    rect('#bb8799', 201, 101, 44, 3);
    rect('#bb8799', 252, 101, 44, 3);
    rect('#714d63', 186, 134, 125, 29);
    rect('#9f6d85', 196, 128, 50, 13);
    rect('#9f6d85', 250, 128, 51, 13);
    rect('#653f54', 196, 140, 105, 4);
    rect('#bb8496', 180, 121, 20, 14);
    rect('#bb8496', 298, 121, 20, 14);
    rect('#915f77', 181, 133, 17, 24);
    rect('#915f77', 300, 133, 17, 24);
    rect('#261e2b', 190, 161, 9, 8);
    rect('#261e2b', 300, 161, 9, 8);
    rect('#c8a0a6', 268, 124, 23, 5);
    rect('#b68b99', 266, 129, 26, 3);
    rect('#d49a76', 271, 171, 18, 5);
    rect('#6b555a', 274, 169, 12, 3);

    rect('#725369', 83, 151, 38, 4);
    rect('#4d354b', 87, 155, 4, 15);
    rect('#4d354b', 113, 155, 4, 15);
    ctx.save();
    ctx.translate(94, 146);
    ctx.scale(1.6, 1.6);
    drawKatana(ctx, 0, 0, -.14);
    ctx.restore();
    cast(140, 176, 2.45);
  } else {
    rect('#222637', 0, 0, 384, 216);
    for (let i = 0; i < 8; i++) {
      rect(i % 2 ? '#3b3d52' : '#303549', i * 61 - 43, 28 + i * 19 % 39, 105, 23);
      rect('#4a465d', i * 61 - 37, 25 + i * 19 % 39, 70, 5);
    }
    for (let i = 0; i < 55; i++) {
      const x = (i * 43 + time * 17) % 384;
      const y = (i * 31 + time * 125) % 216;
      rect('#a3a2be53', x, y, 1, 7);
    }
    rect('#363241', 0, 174, 384, 42);
    if (slide === 1) {
      // Terracotta gable, plaster shop, tiled veranda and brick upstairs house.
      rect('#826057', 28, 114, 84, 62);
      for (let row = 0; row < 8; row++) {
        rect(row % 2 ? '#843f48' : '#a25552', 67 - row * 6, 83 + row * 4, 8 + row * 12, 4);
      }
      rect('#513841', 29, 113, 83, 5);
      rect('#5f4547', 44, 127, 22, 14);
      rect('#c58c67', 47, 129, 7, 9);
      rect('#c58c67', 56, 129, 7, 9);
      rect('#49333c', 80, 133, 18, 41);
      rect('#a67863', 78, 173, 23, 3);

      rect('#66614c', 120, 121, 69, 55);
      rect('#96906b', 123, 126, 63, 4);
      rect('#3d343c', 129, 139, 51, 32);
      rect('#9e7761', 129, 160, 51, 5);
      for (let stripe = 0; stripe < 7; stripe++) {
        rect(stripe % 2 ? '#96614e' : '#c7a67e', 116 + stripe * 11, 130, 11, 10);
      }
      rect('#cfa17a', 133, 155, 9, 5);
      rect('#7f8770', 161, 154, 12, 6);

      rect('#4e676a', 197, 116, 94, 60);
      rect('#3a4754', 192, 107, 104, 11);
      rect('#6d5a65', 200, 102, 88, 5);
      for (let tile = 0; tile < 9; tile++) rect('#586575', 197 + tile * 11, 109, 2, 6);
      rect('#303e4c', 206, 140, 75, 36);
      rect('#879782', 207, 136, 5, 40);
      rect('#879782', 273, 136, 5, 40);
      rect('#bcb28b', 230, 124, 20, 8);
      rect('#5b735c', 263, 161, 9, 11);

      rect('#745060', 305, 91, 62, 85);
      rect('#895c67', 302, 88, 68, 6);
      for (let course = 0; course < 10; course++) rect('#604656', 306, 98 + course * 7, 60, 1);
      rect('#392f40', 318, 105, 24, 20);
      rect('#aa797a', 321, 107, 18, 5);
      rect('#aa797a', 321, 117, 18, 4);
      rect('#b39378', 348, 105, 10, 14);
      rect('#45333e', 337, 141, 19, 35);
      rect('#816e72', 326, 174, 34, 2);

      // The villagers keep walking while Aditya stops in the middle of the lane.
      const stride = Math.sin(time * 4) * 2;
      rect('#2b2733', 53, 190, 33, 4);
      rect('#3b424e', 65 - stride, 176, 6, 14);
      rect('#3b424e', 75 + stride, 176, 6, 14);
      rect('#211f29', 60 - stride, 187, 10, 4);
      rect('#211f29', 70 + stride, 187, 10, 4);
      rect('#59818a', 61, 158, 22, 20);
      rect('#77999a', 62, 164, 19, 2);
      rect('#77999a', 62, 170, 19, 2);
      rect('#b27d69', 58, 167, 5, 9);
      rect('#bd886d', 63, 142, 16, 16);
      rect('#d6a085', 60, 149, 5, 4);
      rect('#c6bbad', 64, 140, 15, 4);
      rect('#322a33', 63, 147, 2, 2);
      rect('#765957', 63, 153, 8, 3);

      rect('#302631', 282, 189, 34, 4);
      rect('#4c3653', 289 - stride, 179, 6, 10);
      rect('#4c3653', 302 + stride, 179, 6, 10);
      rect('#af665a', 286, 158, 21, 25);
      rect('#e39a69', 302, 158, 6, 23);
      rect('#c68067', 288, 179, 17, 3);
      rect('#936151', 288, 143, 17, 15);
      rect('#ae755d', 304, 149, 4, 5);
      rect('#352a38', 287, 139, 19, 7);
      rect('#352a38', 284, 145, 7, 7);
      rect('#27232b', 302, 147, 2, 2);
      rect('#deb675', 291, 152, 2, 3);

      rect('#292633', 322, 184, 28, 3);
      rect('#63575e', 328 + stride, 171, 5, 12);
      rect('#63575e', 340 - stride, 171, 5, 12);
      rect('#827d9f', 325, 154, 22, 18);
      rect('#a6a0b8', 326, 161, 20, 3);
      rect('#d5a180', 329, 140, 15, 14);
      rect('#c9aa75', 327, 137, 19, 6);
      rect('#c9aa75', 337, 142, 12, 2);
      rect('#534052', 337, 146, 7, 2);
      cast(192, 187, 2.2);
      for (let n = 1; n <= 3; n++) rect('#d4badb', 203 + n * 6, 122 - n * 6, 3, 2 + n);
    } else {
      const crenellations = (x: number, y: number, w: number, color: string) => {
        rect(color, x, y, w, 6);
        for (let step = 1; step + 5 < w; step += 11) rect(color, x + step, y - 5, 6, 5);
      };
      const slit = (x: number, y: number) => {
        rect('#312b3a', x, y + 4, 7, 13);
        rect('#312b3a', x + 2, y + 1, 3, 5);
        rect('#b58282', x + 3, y + 6, 1, 8);
      };

      rect('#252837', 104, 128, 228, 58);
      crenellations(100, 123, 235, '#555061');
      rect('#494153', 139, 37, 154, 146);
      rect('#504456', 188, 23, 64, 161);
      crenellations(182, 21, 76, '#776174');
      for (const [x, y] of [[119, 46], [270, 39]]) {
        rect('#5c4c61', x, y, 44, 184 - y);
        rect('#45394e', x + 32, y, 12, 184 - y);
        crenellations(x - 5, y, 54, '#80697d');
        rect('#6e5b70', x + 4, y + 7, 4, 184 - y - 7);
      }

      for (let floor = 0; floor < 5; floor++) {
        const y = 48 + floor * 25;
        for (const x of [133, 177, 207, 234, 255, 286]) {
          if (floor === 4 && x > 177 && x < 255) continue;
          slit(x, y);
        }
        if (floor < 4) rect('#66586a', 140, y + 21, 153, 2);
      }

      rect('#796677', 180, 155, 77, 30);
      crenellations(176, 153, 83, '#897383');
      rect('#282431', 200, 162, 36, 24);
      rect('#282431', 205, 157, 26, 8);
      rect('#282431', 213, 153, 10, 5);
      for (let x = 203; x < 235; x += 6) rect('#64505d', x, 165, 2, 19);
      rect('#82546b', 168, 139, 11, 27);
      rect('#82546b', 259, 139, 11, 27);
      rect('#be899b', 170, 142, 2, 15);
      rect('#be899b', 261, 142, 2, 15);

      for (let i = 0; i < 9; i++) rect('#b0a1c28c', 206 + Math.sin(i * .9 + time) * (3 + i), 24 - i * 3, 12 + i * 2, 4);
      rect('#303b4f', 78, 185, 266, 14);
      for (let x = 83; x < 335; x += 13) rect('#596477', x, 193, 7, 1);
      for (let i = 0; i < 9; i++) rect(i % 2 ? '#746271' : '#8e7481', 92 + i * 14, 184, 14, 3);
      cast(91, 184, .5, false, true);
    }
  }
  rect('#131420', 0, 0, 384, 9);
  rect('#131420', 0, 202, 384, 14);
  ctx.restore();
}
