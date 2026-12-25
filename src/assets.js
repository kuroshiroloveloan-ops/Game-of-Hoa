const BG_WIDTH = 160;
const BG_HEIGHT = 120;

export const PALETTE = [
  'transparent', // 0
  '#ffffff',     // 1: White
  '#ff2121',     // 2: Red
  '#ff93c4',     // 3: Pink
  '#ff8135',     // 4: Orange
  '#fff609',     // 5: Yellow
  '#249ca3',     // 6: Teal
  '#78dc52',     // 7: Green
  '#003fad',     // 8: Blue
  '#87f2ff',     // 9: Light Blue
  '#8e2ec4',     // 10: Purple
  '#a4839f',     // 11: Light Purple / Mauve
  '#5c406c',     // 12: Dark Purple / Night
  '#e5cdc4',     // 13: Tan
  '#91463d',     // 14: Brown
  '#000000',     // 15: Black
];

export function parseSprite(asciiTemplate) {
  const rawLines = String(asciiTemplate).split(/\r?\n/);
  let start = 0;
  let end = rawLines.length - 1;
  while (start <= end && rawLines[start].trim() === '') {
    start += 1;
  }
  while (end >= start && rawLines[end].trim() === '') {
    end -= 1;
  }
  if (start > end) {
    throw new Error('Sprite template cannot be empty');
  }

  const rows = [];
  for (let i = start; i <= end; i += 1) {
    const tokens = rawLines[i].trim().split(/\s+/);
    rows.push(tokens);
  }

  const height = rows.length;
  const width = rows[0].length;
  const pixels = new Uint8Array(width * height);

  for (let y = 0; y < height; y += 1) {
    const row = rows[y];
    if (row.length !== width) {
      throw new Error(`Inconsistent sprite row width at row ${y}: expected ${width}, got ${row.length}`);
    }
    for (let x = 0; x < width; x += 1) {
      const token = row[x];
      if (token === '.') {
        pixels[y * width + x] = 0;
      } else if (/^[0-9a-f]$/i.test(token)) {
        pixels[y * width + x] = Number.parseInt(token, 16);
      } else {
        throw new Error(`Invalid sprite token "${token}" at (${x}, ${y})`);
      }
    }
  }

  return { width, height, pixels };
}

export function flipHorizontal(sprite) {
  const { width, height, pixels } = sprite;
  const flipped = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      flipped[rowOffset + x] = pixels[rowOffset + (width - 1 - x)];
    }
  }
  return { width, height, pixels: flipped };
}

const bunnyR = parseSprite(`
  . . 1 1 . . . . 1 1 . .
  . 1 3 1 . . . . 1 3 1 .
  . 1 3 1 . . . . 1 3 1 .
  . 1 3 1 1 1 1 1 1 3 1 .
  . . 1 1 1 1 1 1 1 1 . .
  . 1 1 f 1 1 1 1 f 1 1 .
  . 1 1 f 1 1 1 1 f 1 1 .
  . 1 3 3 1 1 1 1 3 3 1 .
  . 1 1 1 1 3 3 1 1 1 1 .
  . . 1 1 1 1 1 1 1 1 . .
  . . . 1 1 1 1 1 1 . . .
  3 3 1 1 1 1 1 1 1 1 . .
  3 3 1 1 . . . . 1 1 . .
`);

export const SPRITES = {
  bunnyR,
  bunnyL: flipHorizontal(bunnyR),
  fruit: parseSprite(`
    . . 7 7 7 7 . .
    . 2 2 7 7 2 2 .
    2 2 2 2 2 2 2 2
    2 5 2 2 5 2 2 2
    2 2 2 5 2 2 5 2
    . 2 5 2 2 2 2 .
    . . 2 2 5 2 . .
    . . . 2 2 . . .
  `),
  cake: parseSprite(`
    . . . 2 2 . . .
    . . 3 3 3 3 . .
    . 3 1 3 3 1 3 .
    . 3 3 3 3 3 3 .
    . . d d d d . .
    . . d 4 d 4 . .
    . . d d d d . .
    . . . d d . . .
  `),
  dust: parseSprite(`
    . . f . . f . .
    . f f f f f f .
    f f 1 f f 1 f f
    f f f f f f f f
    f f f f f f f f
    . f f 2 2 f f .
    . f f f f f f .
    . . f . . f . .
  `),
  shield: parseSprite(`
    . . . 5 5 . . .
    . . . 5 5 . . .
    5 5 5 5 5 5 5 5
    . 5 5 5 5 5 5 .
    . . 5 5 5 5 . .
    . . 5 5 5 5 . .
    . 5 5 . . 5 5 .
    5 5 . . . . 5 5
  `),
  clock: parseSprite(`
    . . 8 8 8 8 . .
    . 8 1 1 1 1 8 .
    8 1 1 1 f 1 1 8
    8 1 1 1 f 1 1 8
    8 1 1 f f 1 1 8
    8 1 1 1 1 1 1 8
    . 8 1 1 1 1 8 .
    . . 8 8 8 8 . .
  `),
  life: parseSprite(`
    . 2 2 . . 2 2 .
    2 2 2 2 2 2 2 2
    2 2 2 2 2 2 2 2
    . 2 2 2 2 2 2 .
    . . 2 2 2 2 . .
    . . . 2 2 . . .
  `),
  zhHao: parseSprite(`
    . . . . . . . . . . . .
    . . . 5 . . 5 5 5 5 5 .
    . . 5 5 . . . . . . 5 .
    . 5 . 5 . . . . . 5 . .
    . 5 5 5 5 . . . 5 . . .
    . . . 5 . . . . 5 . . .
    5 5 5 5 5 5 5 5 5 5 5 5
    . . 5 5 . . . . 5 . . .
    . 5 . 5 . . . . 5 . . .
    5 . . . 5 . . . 5 . . .
    . . . . . . . 5 5 . . .
    . . . . . . . . . . . .
  `),
  zhJia: parseSprite(`
    . . 5 . . . . . . . . .
    . . 5 . . 5 5 5 5 5 5 .
    5 5 5 5 5 5 . . . . 5 .
    . . 5 . . 5 . . . . 5 .
    . 5 5 . . 5 . . . . 5 .
    . 5 5 . . 5 . . . . 5 .
    5 . 5 . . 5 . . . . 5 .
    5 . 5 . . 5 . . . . 5 .
    . . 5 . . 5 5 5 5 5 5 .
    . . 5 . . 5 . . . . 5 .
    . 5 . . . . . . . . . .
    . . . . . . . . . . . .
  `),
  heartPop: parseSprite(`
    . 2 2 . 2 2 .
    2 2 2 2 2 2 2
    2 2 2 2 2 2 2
    . 2 2 2 2 2 .
    . . 2 2 2 . .
    . . . 2 . . .
  `),
};

function fillCircle(pixels, cx, cy, r, color) {
  const minY = Math.max(0, cy - r);
  const maxY = Math.min(BG_HEIGHT - 1, cy + r);
  const minX = Math.max(0, cx - r);
  const maxX = Math.min(BG_WIDTH - 1, cx + r);
  const rSq = r * r;

  for (let y = minY; y <= maxY; y += 1) {
    const dy = y - cy;
    const rowOffset = y * BG_WIDTH;
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x - cx;
      if (dx * dx + dy * dy <= rSq) {
        pixels[rowOffset + x] = color;
      }
    }
  }
}

function fillRect(pixels, rx, ry, rw, rh, color) {
  const minY = Math.max(0, ry);
  const maxY = Math.min(BG_HEIGHT, ry + rh);
  const minX = Math.max(0, rx);
  const maxX = Math.min(BG_WIDTH, rx + rw);

  for (let y = minY; y < maxY; y += 1) {
    const rowOffset = y * BG_WIDTH;
    for (let x = minX; x < maxX; x += 1) {
      pixels[rowOffset + x] = color;
    }
  }
}

export function buildBackgroundPixels(level) {
  const skies = [9, 3, 11, 12];
  const safeLevel = Math.max(1, Math.trunc(Number(level) || 1));
  const skyColor = skies[(safeLevel - 1) % skies.length];

  const pixels = new Uint8Array(BG_WIDTH * BG_HEIGHT);
  pixels.fill(skyColor);

  const bands = [2, 4, 5, 7, 8, 10];
  for (let y = 0; y < BG_HEIGHT; y += 1) {
    const dy = y - 135;
    const rowOffset = y * BG_WIDTH;
    for (let x = 0; x < BG_WIDTH; x += 1) {
      const dx = x - 80;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 70 && d < 94) {
        pixels[rowOffset + x] = bands[Math.floor((d - 70) / 4)];
      }
    }
  }

  const clouds = [
    [25, 25],
    [120, 18],
    [90, 45],
    [140, 60],
    [20, 70],
  ];
  for (const [cx, cy] of clouds) {
    fillCircle(pixels, cx, cy, 7, 1);
    fillCircle(pixels, cx + 8, cy + 2, 6, 1);
    fillCircle(pixels, cx - 8, cy + 2, 5, 1);
    fillRect(pixels, cx - 8, cy + 2, 17, 6, 1);
  }

  fillRect(pixels, 0, 112, 160, 8, 7);
  return pixels;
}

export const STRINGS = {
  vi: {
    appTitle: 'Thỏ Hứng Cầu Vồng',
    startTitle: 'Bắt đầu nào!',
    startPrompt: 'Nhấn A / Phím Cách để chơi',
    highScoreLabel: 'Kỷ lục',
    scoreLabel: 'Điểm',
    levelLabel: 'Cấp',
    comboLabel: 'Combo',
    livesLabel: 'Mạng',
    gameOverTitle: 'Hết lượt rồi!',
    newRecordBadge: 'KỶ LỤC MỚI!',
    restartPrompt: 'Nhấn A / Phím Cách để chơi lại',
    sayYummy: 'ngon quá~',
    sayYay: 'x{n} tuyệt!',
    sayCombo5: 'COMBO x{n}!',
    sayCake: 'Ngon tuyệt cú mèo~',
    sayClock: 'Chậm lại~',
    sayShield: 'Khiên bất tử!',
    sayShieldHit: 'hihi!',
    sayLife: 'Yêu bạn nha!',
    sayHurt: 'huhu >_<',
    sayMiss: 'Hụt mất!',
    sayLevelUp: 'Cấp {n}!',
    shieldActive: 'Khiên',
    slowActive: 'Chậm',
    langButton: '繁體原版',
    controlsHint: '← → hoặc A / D để di chuyển • Phím Cách / Nút A để bắt đầu',
  },
  zh: {
    appTitle: 'B3223600 Chloe — 彩虹接草莓',
    startTitle: '開始咯！',
    startPrompt: '按 A / 空白鍵開始',
    highScoreLabel: '記錄',
    scoreLabel: '分數',
    levelLabel: '等級',
    comboLabel: '連擊',
    livesLabel: '生命',
    gameOverTitle: '遊戲結束！',
    newRecordBadge: '新紀錄！',
    restartPrompt: '按 A / 空白鍵再玩一次',
    sayYummy: 'yummy~',
    sayYay: 'x{n} yay!',
    sayCombo5: 'COMBO x{n}!',
    sayCake: '好吃好吃~',
    sayClock: '減速~',
    sayShield: '靠腰!',
    sayShieldHit: 'hihi!',
    sayLife: '愛妳喔!',
    sayHurt: 'huhu >_<',
    sayMiss: '漏掉了!',
    sayLevelUp: 'Level {n}!',
    shieldActive: '護盾',
    slowActive: '減速',
    langButton: 'Tiếng Việt',
    controlsHint: '← → 或 A / D 移動 • 空白鍵 / A 鍵開始',
  },
};
