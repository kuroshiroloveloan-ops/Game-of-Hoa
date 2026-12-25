import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PALETTE,
  parseSprite,
  flipHorizontal,
  SPRITES,
  buildBackgroundPixels,
  STRINGS,
} from '../src/assets.js';

function px(sprite, x, y) {
  return sprite.pixels[y * sprite.width + x];
}

test('PALETTE contains exact 16-color MakeCode Arcade palette', () => {
  assert.equal(PALETTE.length, 16);
  assert.equal(PALETTE[0], 'transparent');
  assert.equal(PALETTE[15], '#000000');
  assert.deepEqual(PALETTE, [
    'transparent',
    '#ffffff',
    '#ff2121',
    '#ff93c4',
    '#ff8135',
    '#fff609',
    '#249ca3',
    '#78dc52',
    '#003fad',
    '#87f2ff',
    '#8e2ec4',
    '#a4839f',
    '#5c406c',
    '#e5cdc4',
    '#91463d',
    '#000000',
  ]);
});

test('parseSprite trims blank lines and maps ., 1..9, and a..f (case-insensitive)', () => {
  const sprite = parseSprite(`

    . 1 9 a
    A d f .

  `);
  assert.equal(sprite.width, 4);
  assert.equal(sprite.height, 2);
  assert.ok(sprite.pixels instanceof Uint8Array);
  assert.deepEqual(Array.from(sprite.pixels), [0, 1, 9, 10, 10, 13, 15, 0]);

  assert.throws(() => parseSprite('   \n  '), /empty/i);
  assert.throws(() => parseSprite('1 2\n1 2 3'), /width/i);
  assert.throws(() => parseSprite('1 g'), /token/i);
});

test('flipHorizontal mirrors rows horizontally without mutating input sprite', () => {
  const original = parseSprite(`
    1 2 3
    4 . f
  `);
  const before = Array.from(original.pixels);
  const flipped = flipHorizontal(original);

  assert.equal(flipped.width, 3);
  assert.equal(flipped.height, 2);
  assert.ok(flipped.pixels instanceof Uint8Array);
  assert.notEqual(flipped.pixels, original.pixels);
  assert.deepEqual(Array.from(original.pixels), before);
  assert.deepEqual(Array.from(flipped.pixels), [3, 2, 1, 15, 0, 4]);
});

test('SPRITES exposes all 11 MakeCode sprites with exact dimensions and pixel values', () => {
  const expectedKeys = [
    'bunnyR',
    'bunnyL',
    'fruit',
    'cake',
    'dust',
    'shield',
    'clock',
    'life',
    'zhHao',
    'zhJia',
    'heartPop',
  ];
  assert.deepEqual(Object.keys(SPRITES).sort(), [...expectedKeys].sort());

  for (const key of expectedKeys) {
    const s = SPRITES[key];
    assert.ok(s.pixels instanceof Uint8Array, `${key}.pixels must be Uint8Array`);
    assert.equal(s.pixels.length, s.width * s.height, `${key} buffer size mismatch`);
  }

  // 1 & 2: bunnyR and bunnyL (12x13) with horizontal tail flip on bottom rows
  assert.equal(SPRITES.bunnyR.width, 12);
  assert.equal(SPRITES.bunnyR.height, 13);
  assert.equal(SPRITES.bunnyL.width, 12);
  assert.equal(SPRITES.bunnyL.height, 13);
  assert.equal(px(SPRITES.bunnyR, 3, 5), 15); // left eye
  assert.equal(px(SPRITES.bunnyR, 8, 5), 15); // right eye
  assert.equal(px(SPRITES.bunnyR, 0, 12), 3); // pink tail on left when facing right
  assert.equal(px(SPRITES.bunnyR, 1, 12), 3);
  assert.equal(px(SPRITES.bunnyR, 10, 12), 0);
  assert.equal(px(SPRITES.bunnyR, 11, 12), 0);
  assert.equal(px(SPRITES.bunnyL, 0, 12), 0);
  assert.equal(px(SPRITES.bunnyL, 1, 12), 0);
  assert.equal(px(SPRITES.bunnyL, 10, 12), 3); // pink tail flipped to right when facing left
  assert.equal(px(SPRITES.bunnyL, 11, 12), 3);
  for (let y = 0; y < 13; y++) {
    for (let x = 0; x < 12; x++) {
      assert.equal(px(SPRITES.bunnyL, x, y), px(SPRITES.bunnyR, 11 - x, y));
    }
  }

  // 3: fruit (8x8 strawberry)
  assert.equal(SPRITES.fruit.width, 8);
  assert.equal(SPRITES.fruit.height, 8);
  assert.equal(px(SPRITES.fruit, 2, 0), 7); // green stem
  assert.equal(px(SPRITES.fruit, 0, 2), 2); // red body
  assert.equal(px(SPRITES.fruit, 1, 3), 5); // yellow seed
  assert.equal(px(SPRITES.fruit, 3, 7), 2); // bottom tip

  // 4: cake (8x8)
  assert.equal(SPRITES.cake.width, 8);
  assert.equal(SPRITES.cake.height, 8);
  assert.equal(px(SPRITES.cake, 3, 0), 2); // cherry
  assert.equal(px(SPRITES.cake, 2, 1), 3); // pink frosting
  assert.equal(px(SPRITES.cake, 2, 2), 1); // white cream dot
  assert.equal(px(SPRITES.cake, 2, 4), 13); // tan sponge ('d')
  assert.equal(px(SPRITES.cake, 3, 5), 4); // orange layer

  // 5: dust (8x8 soot sprite)
  assert.equal(SPRITES.dust.width, 8);
  assert.equal(SPRITES.dust.height, 8);
  assert.equal(px(SPRITES.dust, 2, 0), 15); // black spikes ('f')
  assert.equal(px(SPRITES.dust, 2, 2), 1); // left white eye
  assert.equal(px(SPRITES.dust, 5, 2), 1); // right white eye
  assert.equal(px(SPRITES.dust, 3, 5), 2); // red mouth

  // 6: shield (8x8 yellow star)
  assert.equal(SPRITES.shield.width, 8);
  assert.equal(SPRITES.shield.height, 8);
  assert.equal(px(SPRITES.shield, 3, 0), 5);
  assert.equal(px(SPRITES.shield, 0, 2), 5);
  assert.equal(px(SPRITES.shield, 0, 7), 5);
  assert.equal(px(SPRITES.shield, 3, 7), 0);
  assert.equal(px(SPRITES.shield, 7, 7), 5);

  // 7: clock (8x8)
  assert.equal(SPRITES.clock.width, 8);
  assert.equal(SPRITES.clock.height, 8);
  assert.equal(px(SPRITES.clock, 2, 0), 8); // blue rim
  assert.equal(px(SPRITES.clock, 2, 1), 1); // white dial
  assert.equal(px(SPRITES.clock, 4, 2), 15); // clock hand ('f')
  assert.equal(px(SPRITES.clock, 3, 4), 15);

  // 8: life (8x6 heart pickup)
  assert.equal(SPRITES.life.width, 8);
  assert.equal(SPRITES.life.height, 6);
  assert.equal(px(SPRITES.life, 1, 0), 2);
  assert.equal(px(SPRITES.life, 3, 0), 0);
  assert.equal(px(SPRITES.life, 3, 5), 2);
  assert.equal(px(SPRITES.life, 4, 5), 2);

  // 9: zhHao (12x12 pixel character 好)
  assert.equal(SPRITES.zhHao.width, 12);
  assert.equal(SPRITES.zhHao.height, 12);
  assert.equal(px(SPRITES.zhHao, 3, 1), 5);
  assert.equal(px(SPRITES.zhHao, 0, 6), 5);
  assert.equal(px(SPRITES.zhHao, 11, 6), 5);
  assert.equal(px(SPRITES.zhHao, 7, 10), 5);
  assert.equal(px(SPRITES.zhHao, 0, 11), 0);

  // 10: zhJia (12x12 pixel character 加)
  assert.equal(SPRITES.zhJia.width, 12);
  assert.equal(SPRITES.zhJia.height, 12);
  assert.equal(px(SPRITES.zhJia, 2, 0), 5);
  assert.equal(px(SPRITES.zhJia, 0, 2), 5);
  assert.equal(px(SPRITES.zhJia, 10, 8), 5);
  assert.equal(px(SPRITES.zhJia, 1, 10), 5);
  assert.equal(px(SPRITES.zhJia, 0, 11), 0);

  // 11: heartPop (7x6 floating heart)
  assert.equal(SPRITES.heartPop.width, 7);
  assert.equal(SPRITES.heartPop.height, 6);
  assert.equal(px(SPRITES.heartPop, 1, 0), 2);
  assert.equal(px(SPRITES.heartPop, 3, 0), 0);
  assert.equal(px(SPRITES.heartPop, 3, 5), 2);
  assert.equal(px(SPRITES.heartPop, 2, 5), 0);
});

test('buildBackgroundPixels renders sky cycle across levels 1..5, rainbow bands, clouds, and grass', () => {
  const bg0 = buildBackgroundPixels(0);
  const bg1 = buildBackgroundPixels(1);
  const bg2 = buildBackgroundPixels(2);
  const bg3 = buildBackgroundPixels(3);
  const bg4 = buildBackgroundPixels(4);
  const bg5 = buildBackgroundPixels(5);

  assert.ok(bg1 instanceof Uint8Array);
  assert.equal(bg1.length, 160 * 120);

  // Sky cycle [9, 3, 11, 12] with wrap at level 5 and clamp for <= 0
  assert.equal(bg0[0], 9);
  assert.equal(bg1[0], 9);
  assert.equal(bg2[0], 3);
  assert.equal(bg3[0], 11);
  assert.equal(bg4[0], 12);
  assert.equal(bg5[0], 9);

  // Rainbow bands [2, 4, 5, 7, 8, 10] centered at (80, 135) for 70 <= d < 94
  assert.equal(bg1[63 * 160 + 80], 2);  // d = 72 -> band 0 (red)
  assert.equal(bg1[59 * 160 + 80], 4);  // d = 76 -> band 1 (orange)
  assert.equal(bg1[55 * 160 + 80], 5);  // d = 80 -> band 2 (yellow)
  assert.equal(bg1[54 * 160 + 60], 7);  // d ≈ 83.43 -> band 3 (green, clear of clouds)
  assert.equal(bg1[49 * 160 + 60], 8);  // d ≈ 88.29 -> band 4 (blue, clear of clouds)
  assert.equal(bg1[45 * 160 + 60], 10); // d ≈ 92.20 -> band 5 (purple, clear of clouds)
  assert.equal(bg1[40 * 160 + 60], 9);  // d ≈ 97.08 -> sky outside outer edge
  assert.equal(bg1[66 * 160 + 80], 9);  // d = 69 -> sky inside inner edge

  // Clouds drawn in white (1), including over rainbow at [20, 70]
  assert.equal(bg1[25 * 160 + 25], 1);  // cloud 1 center (25, 25)
  assert.equal(bg1[27 * 160 + 33], 1);  // cloud 1 right lobe (cx + 8, cy + 2)
  assert.equal(bg1[27 * 160 + 17], 1);  // cloud 1 left lobe (cx - 8, cy + 2)
  assert.equal(bg1[32 * 160 + 25], 1);  // cloud 1 base rect (y = 27..32)
  assert.equal(bg1[18 * 160 + 120], 1); // cloud 2 center (120, 18)
  assert.equal(bg1[45 * 160 + 90], 1);  // cloud 3 center (90, 45)
  assert.equal(bg1[60 * 160 + 140], 1); // cloud 4 center (140, 60)
  assert.equal(bg1[70 * 160 + 20], 1);  // cloud 5 center (20, 70) overlays rainbow

  // Grass floor rect (x = 0..159, y = 112..119) in green (7), painted over rainbow ends
  assert.equal(bg1[115 * 160 + 80], 7);
  assert.equal(bg1[112 * 160 + 6], 7);
  assert.equal(bg1[119 * 160 + 159], 7);
});

test('STRINGS.vi and STRINGS.zh expose identical required key sets with non-empty strings', () => {
  const requiredKeys = [
    'appTitle',
    'startTitle',
    'startPrompt',
    'highScoreLabel',
    'scoreLabel',
    'levelLabel',
    'comboLabel',
    'livesLabel',
    'gameOverTitle',
    'newRecordBadge',
    'restartPrompt',
    'sayYummy',
    'sayYay',
    'sayCombo5',
    'sayCake',
    'sayClock',
    'sayShield',
    'sayShieldHit',
    'sayLife',
    'sayHurt',
    'sayMiss',
    'sayLevelUp',
    'shieldActive',
    'slowActive',
    'langButton',
    'controlsHint',
  ];

  const viKeys = Object.keys(STRINGS.vi).sort();
  const zhKeys = Object.keys(STRINGS.zh).sort();
  assert.deepEqual(viKeys, zhKeys);
  assert.deepEqual(viKeys, [...requiredKeys].sort());

  for (const key of requiredKeys) {
    assert.equal(typeof STRINGS.vi[key], 'string', `STRINGS.vi.${key} must be string`);
    assert.ok(STRINGS.vi[key].length > 0, `STRINGS.vi.${key} must be non-empty`);
    assert.equal(typeof STRINGS.zh[key], 'string', `STRINGS.zh.${key} must be string`);
    assert.ok(STRINGS.zh[key].length > 0, `STRINGS.zh.${key} must be non-empty`);
  }

  assert.equal(STRINGS.vi.appTitle, 'Thỏ Hứng Cầu Vồng');
  assert.equal(STRINGS.zh.appTitle, 'B3223600 Chloe — 彩虹接草莓');
  assert.equal(STRINGS.vi.sayYay, 'x{n} tuyệt!');
  assert.equal(STRINGS.zh.sayYay, 'x{n} yay!');
  assert.equal(STRINGS.vi.sayCombo5, 'COMBO x{n}!');
  assert.equal(STRINGS.zh.sayCombo5, 'COMBO x{n}!');
  assert.equal(STRINGS.vi.sayLevelUp, 'Cấp {n}!');
  assert.equal(STRINGS.zh.sayLevelUp, 'Level {n}!');
  assert.equal(STRINGS.vi.langButton, '繁體原版');
  assert.equal(STRINGS.zh.langButton, 'Tiếng Việt');
});
