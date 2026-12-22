import { C } from "./palette";

/** Hand-drawn pixel sprites. One character per pixel; "." is transparent. */
export type Sprite = { rows: string[]; pal: Record<string, string> };

/** Draw the left half including the centre column; the right half is its mirror. */
const mirror = (half: string[]): string[] => half.map((r) => r + [...r].slice(0, -1).reverse().join(""));

const MOTH = { K: C.ink, O: "#c8743a", D: "#7a3a26", Y: C.yellow, W: C.cream, L: "#e89a52" };

const mothSpread = mirror([
  "........K...",
  ".........K..",
  ".KKKK.....KK",
  "KDLLLKK..KWW",
  "KLOYOOLKKWWW",
  "KOYKYOOOKWKW",
  "KOOYOOOOKWKW",
  ".KOOOOOOKWWW",
  ".KDOOOOKKKWW",
  "..KKDDOOKWWW",
  "....KOOOKDDD",
  "....KDOKKWWW",
  ".....KK..KDD",
  "..........KW",
  "...........K",
]);
const mothUp = mirror([
  "..KK....K...",
  ".KDLK....K..",
  ".KOOLK....KK",
  ".KOYOLK..KWW",
  ".KYKYOLKKWWW",
  "..KOYOOOKWKW",
  "..KOOOOOKWKW",
  "...KOOOOKWWW",
  "...KDOOKKKWW",
  "....KOOOKWWW",
  "....KDOOKDDD",
  ".....KDKKWWW",
  "......K..KDD",
  "..........KW",
  "...........K",
]);
const mothDown = mirror([
  "........K...",
  ".........K..",
  "..........KK",
  ".........KWW",
  "...KKKKKKWWW",
  "..KLLLLLKWKW",
  ".KLOYOOOKWKW",
  ".KOYKYOOKWWW",
  "KOOOYOOOKKWW",
  "KDOOOOOOKWWW",
  "KDOOODOOKDDD",
  ".KDDKKDOKWWW",
  "..KK..KK.KDD",
  "..........KW",
  "...........K",
]);

export const SPRITES = {
  moth0: { rows: mothUp, pal: MOTH },
  moth1: { rows: mothSpread, pal: MOTH },
  moth2: { rows: mothDown, pal: MOTH },
  mothDive: { rows: [...mothUp].reverse(), pal: MOTH },

  // ---------- one per answer tier (12×12) ----------
  common: {
    rows: ["..KKKKKKK...", "..KWWWWWKK..", "..KWWWWWKGK.", "..KWWWWWKKK.", "..KWGGGGWWK.", "..KWWWWWWWK.", "..KWGGGGGWK.", "..KWWWWWWWK.", "..KWGGGWWWK.", "..KWWWWWWWK.", "..KWWWWWWWK.", "..KKKKKKKKK."],
    pal: { K: C.ink, W: C.white, G: C.grey },
  },
  uncommon: {
    rows: [".KKKKKKKKK..", ".KBBBBBBBBK.", "KDBBBBBBBBK.", "KDBWWWWWBBK.", "KDBWKKKWBBK.", "KDBWWWWWBBK.", "KDBBBBBBBBK.", "KDBBBBBBBBK.", "KDBBBBBBBBK.", "KDKKKKKKKKK.", "KWWWWWWWWWK.", ".KKKKKKKKKK."],
    pal: { K: C.ink, B: C.blueHi, D: C.blueLo, W: C.cream },
  },
  rare: {
    rows: ["...KK..KK...", "..KGK..KHK..", ".KGGK..KHHK.", ".KGGGKKHHHK.", ".KGGGGHHHHK.", "..KGGGHHHK..", "...KKGHKK...", "....KGHK....", "....KGHK....", "....KGHK....", "....KGHK....", ".....KK....."],
    pal: { K: C.ink, G: C.grey, H: C.greyHi },
  },
  deep: {
    rows: ["......KKK...", ".....KPPKK..", "....KPPPKYK.", "....KPYPPKK.", "...KPPPPPK..", "...KPPPPYK..", "..KPPYPPPPK.", "..KPPPPPPPK.", ".KRRRRRRRRRK", "KKPPPPPPPPPK", "KPPPPPPPPPPK", ".KKKKKKKKKK."],
    pal: { K: C.ink, P: "#6a3f9a", Y: C.yellow, R: C.red },
  },
  unique: {
    rows: ["............", "..KKKKKKKK..", ".KWSSWSSTSK.", "KWSSWSSTSSTK", "KKKKKKKKKKKK", "KSWSSSSSTTDK", ".KSWSSSTTDK.", "..KSWSSTDK..", "...KSWTDK...", "....KSDK....", ".....KK.....", "............"],
    pal: { K: C.ink, W: C.white, S: C.sky, T: "#4aa3c8", D: "#2b6f9a" },
  },
  pearl: {
    rows: [".....KK.....", "....KWWK....", "...KWWWWK...", "..KWWWWWWK..", "..KRRWWRRK..", ".KWWRRRRWWK.", ".KYYWWWWYYK.", ".KYYYYYYYYK.", ".KGYYYYYYGK.", "..KGGYYGGK..", "...KGGGGK...", "....KKKK...."],
    pal: { K: C.ink, W: C.white, R: C.red, Y: C.yellow, G: C.orange },
  },
  surfaced: {
    rows: ["............", "............", ".KK...KK.KK.", ".KGK..KGKKHK", ".KGGK.KGGKHK", ".KGGGKKGGKHK", ".KGGGKKGGKHK", ".KGGK.KGGKHK", ".KGK..KGKKHK", ".KK...KK.KK.", "............", "............"],
    pal: { K: C.ink, G: C.grey, H: C.greyLo },
  },

  // ---------- locals ----------
  cursor: {
    rows: ["K.......", "KK......", "KWK.....", "KWWK....", "KWWWK...", "KWWWWK..", "KWWWWWK.", "KWWWKKKK", "KWKWK...", "KK.KWK..", "...KWK..", "....K..."],
    pal: { K: C.ink, W: C.white },
  },
  mail: {
    rows: ["KKKKKKKKKKK", "KDWWWWWWWDK", "KWDWWWWWDWK", "KWWDWWWDWWK", "KWWWDRDWWWK", "KWWWWWWWWWK", "KKKKKKKKKKK"],
    pal: { K: C.ink, W: C.cream, D: C.plateLo, R: C.red },
  },
  cookie: {
    rows: ["..KKKK...", ".KBBBBK..", "KBDBBBKK.", "KBBBBDBBK", "KBBDBBBBK", "KBBBBBDBK", ".KBDBBBK.", "..KKKKK.."],
    pal: { K: C.ink, B: "#d69a55", D: "#6b3524" },
  },
  daemon0: {
    rows: ["K.......K...", "KRK...KRK...", "KRRKKKRRK..K", ".KRRRRRK.K.K", ".KWKRWKRKKKK", ".KWKRWKRK.K.", ".KRRRRRRK.K.", "..KRKKRK..K.", ".KRRRRRRKKR.", "KRKRRRRKRKK.", ".K.KRRRK..K.", "...KRKRK..K.", "...KK.KK..K."],
    pal: { K: C.ink, R: "#e2574a", W: C.white },
  },
  daemon1: {
    rows: ["K.......K...", "KRK...KRK...", "KRRKKKRRK..K", ".KRRRRRK.K.K", ".KRRRRRRKKKK", ".KKKRKKRK.K.", ".KRRRRRRK.K.", "..KRKKRK..K.", ".KRRRRRRKKR.", "KRKRRRRKRKK.", ".K.KRRRK..K.", "...KRKRK..K.", "...KK.KK..K."],
    pal: { K: C.ink, R: "#e2574a", W: C.white },
  },
  gc: {
    rows: ["......KK........", "......KYK.......", "..KKKKKKKKKK....", ".KGGGGGGGGGGK...", ".KGKKKKKKHHGK...", ".KGKSSKSKHHGK...", ".KGKSSKSKHHGKKK.", ".KGKKKKKKHHGKOOK", ".KGGGGGGGGGGKOOK", ".KLLLLLLLLLLKOOK", "KKKKKKKKKKKKKKKK", "KDKDDKDDKDDKDKK.", ".KKKKKKKKKKKKK.."],
    pal: { K: C.ink, G: C.green, H: "#8ee07f", L: "#3a8a4a", S: C.sky, Y: C.yellow, O: C.orange, D: C.greyLo },
  },
  bit0: { rows: [".OOO.", "O...O", "O...O", "O...O", "O...O", ".OOO."], pal: { O: C.orange } },
  bit1: { rows: ["..O..", ".OO..", "..O..", "..O..", "..O..", ".OOO."], pal: { O: C.yellow } },
  electron: { rows: ["..S..", ".SWS.", "SWWWS", ".SWS.", "..S.."], pal: { S: "#4aa3c8", W: C.white } },
  bin: {
    rows: ["....KKKKKK....", "..KKHHHHHHKK..", ".KHHHHHHHHHHK.", ".KKKKKKKKKKKK.", ".KWGWGGWGGWGK.", ".KWGWGGWGGWGK.", "..KGWGGWGWGK..", "..KGWGGWGWGK..", "..KGWGGWGWGK..", "..KGWGGWGWGK..", "...KWGGWGGK...", "...KWGGWGGK...", "...KKKKKKKK..."],
    pal: { K: C.ink, H: C.greyHi, W: C.greyHi, G: C.grey },
  },
  grave: {
    rows: ["...KKKKKK...", "..KHGGGGGK..", ".KHGGGGGGGK.", ".KGGKKKGGLK.", ".KGGGKGGGLK.", ".KGGGKGGGLK.", ".KGGGGGGGLK.", ".KGKKKKKGLK.", ".KGGGGGGGLK.", ".KGGGGGGGLK.", "KNNKNNNKNNNK", "NNNNNNNNNNNN"],
    pal: { K: C.ink, H: C.greyHi, G: C.grey, L: C.greyLo, N: "#4e7a3a" },
  },
  bottle: {
    rows: ["...KKKK...", "...KBBK...", "...KKKK...", "...KSSK...", "..KSWSSK..", ".KSWSGSSK.", "KSWSGGSGSK", "KSWGGSGGSK", "KSSGSGGSSK", "KSSSGGSSTK", ".KSSSSSTK.", "..KKKKKK.."],
    pal: { K: C.ink, B: "#a86a3a", S: C.sky, W: C.white, G: C.greyHi, T: "#4aa3c8" },
  },
  mug: {
    rows: [".KKKKKKKK....", "KWWWWWWWWK...", "KKBBBBBBKKKK.", "KRKKKKKKRKRRK", "KRRRRRRRRK.RK", "KRWRRWWRRK.RK", "KRRWRRRRRKRRK", "KRWRRRRRRKKK.", "KRRRRRRRDK...", "KRRRRRRDDK...", ".KKKKKKKK...."],
    pal: { K: C.ink, W: C.greyHi, B: "#4a2620", R: C.red, D: C.redDk },
  },
  plant: {
    rows: ["......KK......", ".....KGGK.....", ".KK..KGHK.....", "KGGK.KGHK.KK..", "KGHK.KGHKKGGK.", "KGHKKKGHKKGHK.", ".KGGGGGHK.KGHK", "..KKKKGHKKGGK.", ".....KGHGGKK..", ".....KGHKK....", "..KKKKKKKKK...", "..KOOOOOOOK...", "...KOOOODK....", "...KOOOODK....", "....KKKKK....."],
    pal: { K: C.ink, G: "#3f8f4a", H: "#7ccf6a", O: C.orange, D: "#a8552a" },
  },
  duck: {
    rows: ["...KKKK....", "..KYYYYK...", "..KYKYYYK..", "OOKYYYYYK..", ".OKYYYYK..K", "..KYYYYKKYK", ".KYYYYYYYYK", "KYYYLLYYYYK", "KYYYYLLYYK.", ".KYYYYYYK..", "..KKKKKK..."],
    pal: { K: C.ink, Y: C.yellow, L: C.orange, O: C.orange },
  },
} satisfies Record<string, Sprite>;

export type SpriteName = keyof typeof SPRITES;

export function spriteSize(name: SpriteName): { w: number; h: number } {
  const s = SPRITES[name];
  return { w: Math.max(...s.rows.map((r) => r.length)), h: s.rows.length };
}

const cache = new Map<string, HTMLCanvasElement>();

export function spriteCanvas(name: SpriteName): HTMLCanvasElement {
  const hit = cache.get(name);
  if (hit) return hit;
  const { w, h } = spriteSize(name);
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;
  const { rows, pal } = SPRITES[name] as Sprite;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!pal[ch]) return;
      g.fillStyle = pal[ch];
      g.fillRect(x, y, 1, 1);
    }),
  );
  cache.set(name, cv);
  return cv;
}

export function drawSprite(g: CanvasRenderingContext2D, name: SpriteName, x: number, y: number, flip = false): void {
  const cv = spriteCanvas(name);
  if (!flip) return void g.drawImage(cv, Math.round(x), Math.round(y));
  g.save();
  g.translate(Math.round(x) + cv.width, Math.round(y));
  g.scale(-1, 1);
  g.drawImage(cv, 0, 0);
  g.restore();
}
