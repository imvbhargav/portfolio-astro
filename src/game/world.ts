import type { Rune } from './runes';

export const view = { width: 384, height: 216 };
export const roofWidth = 1900;

type Rect = [x: number, y: number, width: number, height: number];
type Point = [x: number, y: number];
export type Stage = {
  foes: Point[];
  rune?: { kind: Rune; x: number; y: number };
  width: number;
  ground: Rect[];
  shelves: Rect[];
  checkpoint: Point;
  hazards: Rect[];
  exit: Point;
  palette: [sky: string, mist: string, hill: string, soil: string, turf: string, light: string];
};

export const stages: Stage[] = [
  {
    ground: [[0,181,340,50],[397,181,277,50],[728,181,552,50]],
    shelves: [[98,148,84,9],[185,115,65,9],[274,143,65,9],[467,145,70,9],[555,111,73,9],[634,140,55,9],[810,145,92,9],[934,130,58,9]],
    foes: [[132,181],[480,181],[905,181]], width: 1280,
    checkpoint: [765,181], hazards: [[977,173,52,8]], exit: [1205,181],
    rune: { kind: "flame", x: 218, y: 101 },
    palette: ['#151b25','#292c3b','#343846','#3c3b43','#807477','#e5aa73']
  },
  {
    ground: [[0,181,232,50],[299,181,168,50],[530,181,190,50],[794,181,166,50],[1024,181,256,50]],
    shelves: [[155,143,64,9],[244,137,44,9],[327,119,55,9],[422,146,67,9],[567,145,64,9],[646,112,61,9],[731,138,54,9],[837,145,70,9],[962,140,58,9]],
    foes: [[128,181],[385,181],[625,181],[855,181]], width: 1280,
    checkpoint: [828,181], hazards: [[895,173,37,8],[1100,173,54,8]], exit: [1218,181],
    rune: { kind: "spark", x: 352, y: 105 },
    palette: ['#141b24','#253037','#38454b','#343f43','#7d9291','#b4b78a']
  },
  {
    ground: [[0,182,258,50],[329,182,144,50],[549,182,147,50],[770,182,154,50],[993,182,287,50]],
    shelves: [[117,146,67,9],[202,112,55,9],[274,137,47,9],[364,145,62,9],[465,136,60,9],[573,125,60,9],[637,91,57,9],[711,133,52,9],[818,147,63,9],[915,135,59,9],[1062,140,60,9]],
    foes: [[112,182],[150,182],[365,182],[611,182],[1037,182]], width: 1280,
    checkpoint: [815,182], hazards: [[398,174,44,8],[850,174,46,8],[1117,174,36,8]], exit: [1220,182],
    rune: { kind: "wave", x: 664, y: 77 },
    palette: ['#1a1923','#302a3a','#44384c','#453c48','#927d90','#e7bb9a']
  },
  {
    ground: [[0,183,280,50],[349,183,190,50],[610,183,160,50],[834,183,446,50]],
    shelves: [[86,145,73,9],[169,111,63,9],[248,145,77,9],[367,142,84,9],[490,144,69,9],[553,128,63,9],[632,145,74,9],[701,108,63,9],[764,139,54,9],[930,141,81,9]],
    foes: [[123,183],[196,183],[407,183],[470,183],[690,183],[890,183]], width: 1280,
    checkpoint: [860,183], hazards: [[964,175,49,8]], exit: [1232,183],
    rune: { kind: "light", x: 736, y: 94 },
    palette: ['#211a22','#3d272c','#503439','#4c363b','#a4786a','#e9a16f']
  },
  {
    ground: [[0,181,265,50],[337,181,155,50],[565,181,167,50],[805,181,1095,50]],
    shelves: [[92,146,74,9],[171,112,68,9],[246,142,65,9],[364,142,64,9],[439,109,67,9],[514,135,58,9],[613,144,80,9],[687,111,66,9],[751,139,62,9],[894,140,71,9],[971,109,63,9]],
    foes: [[125,181],[197,181],[389,181],[450,181],[646,181],[865,181],[1032,181]], width: roofWidth,
    checkpoint: [825,181], hazards: [[929,173,45,8]], exit: [1810,181],
    palette: ['#131823','#282b40','#383b50','#3b3d4e','#9493aa','#d7acb6']
  }
];

export const roofTrials: { forge: Point; guardian: Point }[] = [
  { forge: [1090,181], guardian: [1170,181] },
  { forge: [1265,181], guardian: [1345,181] },
  { forge: [1440,181], guardian: [1520,181] },
  { forge: [1615,181], guardian: [1700,181] }
];

export function stepBody(
  player: { x: number; y: number; vx: number; vy: number; grounded: boolean },
  platforms: Rect[], direction: number, dt: number, width: number
) {
  const beforeX = player.x;
  const beforeY = player.y;
  const wasGrounded = player.grounded;
  const target = direction * 126;
  const acceleration = (direction ? 1100 : 1450) * dt;
  player.vx += Math.sign(target - player.vx) * Math.min(Math.abs(target - player.vx), acceleration);
  player.x = Math.max(7, Math.min(width - 7, player.x + player.vx * dt));
  player.vy = Math.min(400, player.vy + 735 * dt);
  player.y += player.vy * dt;
  player.grounded = false;
  if (player.vy < 0) return;

  const footReach = 8;
  const ledgeGrace = 7;
  let landing: Rect | undefined;
  for (const platform of platforms) {
    const [left, top, span] = platform;
    const right = left + span;
    if (player.y < top || beforeY > top + ledgeGrace) continue;

    const over = (x: number) => x >= left - footReach && x <= right + footReach;
    const crossing = beforeY <= top;
    const fall = player.y - beforeY;
    const contact = crossing && fall > 0 ? (top - beforeY) / fall : 1;
    const contactX = beforeX + (player.x - beforeX) * contact;
    const movingIntoLedge = (beforeX < left && player.x > beforeX && over(player.x)) ||
      (beforeX > right && player.x < beforeX && over(player.x));
    const onTop = crossing && (over(player.x) || (!wasGrounded && over(contactX)));
    if ((onTop || (!wasGrounded && movingIntoLedge)) && (!landing || top < landing[1])) landing = platform;
  }
  if (landing) {
    const [left, top, span] = landing;
    const right = left + span;
    if (!wasGrounded && (player.x < left || player.x > right)) {
      player.x = Math.max(left + 2, Math.min(right - 2, player.x));
      player.vx *= .45;
    }
    player.y = top;
    player.vy = 0;
    player.grounded = true;
  }
}
