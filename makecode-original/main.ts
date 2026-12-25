namespace SpriteKind {
    export const Fruit = SpriteKind.create()
    export const Cake = SpriteKind.create()
    export const Dust = SpriteKind.create()
    export const Pop = SpriteKind.create()
    export const Shield = SpriteKind.create()
    export const Clock = SpriteKind.create()
    export const Life = SpriteKind.create()
}
// ---- 狀態變數 ----
sprites.onOverlap(SpriteKind.Player, SpriteKind.Clock, function (sprite, otherSprite) {
    otherSprite.destroy(effects.confetti, 150)
    music.magicWand.play()
    if (!(slowMo)) {
        slowMo = true
        scaleSpeeds(0.4)
    }
    slowUntil = game.runtime() + 5000
    sprite.sayText("減速~", 800, false)
})
// ---- 接草莓 ----
sprites.onOverlap(SpriteKind.Player, SpriteKind.Fruit, function (sprite, otherSprite) {
    otherSprite.destroy(effects.hearts, 150)
    combo += 1
    info.changeScoreBy(1 + Math.idiv(combo, 5))
    if (combo % 5 == 0) {
        info.changeScoreBy(2)
        pop(zhJia)
        sprite.sayText("COMBO x" + combo + "!", 700, false)
    } else {
        sprite.sayText(combo >= 3 ? "x" + combo + " yay!" : "yummy~", 500, false)
        pop(zhHao)
    }
    music.baDing.play()
    checkLevel()
})
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    bunny.setImage(bunnyL)
})
function spawnPower () {
    t = randint(0, 2)
    if (t == 0) {
        return sprites.create(img`
            . . . 5 5 . . . 
            . . . 5 5 . . . 
            5 5 5 5 5 5 5 5 
            . 5 5 5 5 5 5 . 
            . . 5 5 5 5 . . 
            . . 5 5 5 5 . . 
            . 5 5 . . 5 5 . 
            5 5 . . . . 5 5 
            `, SpriteKind.Shield)
    } else if (t == 1) {
        return sprites.create(img`
            . . 8 8 8 8 . . 
            . 8 1 1 1 1 8 . 
            8 1 1 1 f 1 1 8 
            8 1 1 1 f 1 1 8 
            8 1 1 f f 1 1 8 
            8 1 1 1 1 1 1 8 
            . 8 1 1 1 1 8 . 
            . . 8 8 8 8 . . 
            `, SpriteKind.Clock)
    }
    return sprites.create(img`
        . 2 2 . . 2 2 . 
        2 2 2 2 2 2 2 2 
        2 2 2 2 2 2 2 2 
        . 2 2 2 2 2 2 . 
        . . 2 2 2 2 . . 
        . . . 2 2 . . . 
        `, SpriteKind.Life)
}
// ---- 背景：天空、彩虹、雲、草地 ----
function makeBackground (lv: number) {
    bg = image.create(160, 120)
    bg.fill(skies[(lv - 1) % skies.length])
    bands = [
    2,
    4,
    5,
    7,
    8,
    10
    ]
    for (let x = 0; x <= 159; x++) {
        for (let y = 60; y < 120; y++) {
            let dx = x - 80
            let dy = y - 135
            let d = Math.sqrt(dx * dx + dy * dy)
            if (d >= 70 && d < 94) {
                bg.setPixel(x, y, bands[Math.idiv(d - 70, 4)])
            }
        }
    }
    clouds = [
    [25, 25],
    [120, 18],
    [90, 45],
    [140, 60],
    [20, 70]
    ]
    for (let c of clouds) {
        bg.fillCircle(c[0], c[1], 7, 1)
bg.fillCircle(c[0] + 8, c[1] + 2, 6, 1)
bg.fillCircle(c[0] - 8, c[1] + 2, 5, 1)
bg.fillRect(c[0] - 8, c[1] + 2, 17, 6, 1)
    }
    bg.fillRect(0, 112, 160, 8, 7)
    return bg
}
controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    bunny.setImage(bunnyR)
})
// ---- 接住蛋糕 ----
sprites.onOverlap(SpriteKind.Player, SpriteKind.Cake, function (sprite, otherSprite) {
    otherSprite.destroy(effects.confetti, 200)
    combo += 1
    info.changeScoreBy(3)
    sprite.sayText("好吃好吃~", 600, false)
    pop(heartPop)
    music.powerUp.play()
    checkLevel()
})
sprites.onOverlap(SpriteKind.Player, SpriteKind.Life, function (sprite, otherSprite) {
    otherSprite.destroy(effects.hearts, 150)
    music.magicWand.play()
    if (info.life() < 5) {
        info.changeLifeBy(1)
    } else {
        info.changeScoreBy(5)
    }
    sprite.sayText("愛妳喔!", 800, false)
    pop(heartPop)
})
function scaleSpeeds (factor: number) {
    kinds = [
    SpriteKind.Fruit,
    SpriteKind.Cake,
    SpriteKind.Dust,
    SpriteKind.Shield,
    SpriteKind.Clock,
    SpriteKind.Life
    ]
    for (let k of kinds) {
        for (let s of sprites.allOfKind(k)) {
            s.vy = s.vy * factor
        }
    }
}
// ---- 輔助功能 ----
function pop (pic: Image) {
    p = sprites.create(pic, SpriteKind.Pop)
    p.setFlag(SpriteFlag.Ghost, true)
    p.setPosition(bunny.x, bunny.y - 16)
    p.vy = -30
    p.lifespan = 600
}
// ----佈滿煤塵 ----
sprites.onOverlap(SpriteKind.Player, SpriteKind.Dust, function (sprite, otherSprite) {
    if (game.runtime() < shieldUntil) {
        otherSprite.destroy(effects.fire, 150)
        sprite.sayText("hihi!", 400, false)
    } else if (game.runtime() < hurtUntil) {
        otherSprite.destroy()
    } else {
        otherSprite.destroy(effects.smiles, 150)
        hurtUntil = game.runtime() + 800
        combo = 0
        info.changeLifeBy(-1)
        sprite.sayText("huhu >_<", 700, false)
        scene.cameraShake(3, 250)
        music.smallCrash.play()
    }
})
function spawnItem () {
    let item: Sprite
roll = randint(1, 100)
    dustLimit = 100 - Math.min(40, 20 + level * 3)
    if (roll > dustLimit) {
        item = sprites.create(img`
            . . f . . f . . 
            . f f f f f f . 
            f f 1 f f 1 f f 
            f f f f f f f f 
            f f f f f f f f 
            . f f 2 2 f f . 
            . f f f f f f . 
            . . f . . f . . 
            `, SpriteKind.Dust)
    } else if (roll <= 10) {
        item = spawnPower()
    } else if (roll <= 26) {
        item = sprites.create(img`
            . . . 2 2 . . . 
            . . 3 3 3 3 . . 
            . 3 1 3 3 1 3 . 
            . 3 3 3 3 3 3 . 
            . . d d d d . . 
            . . d 4 d 4 . . 
            . . d d d d . . 
            . . . d d . . . 
            `, SpriteKind.Cake)
    } else {
        item = sprites.create(img`
            . . 7 7 7 7 . . 
            . 2 2 7 7 2 2 . 
            2 2 2 2 2 2 2 2 
            2 5 2 2 5 2 2 2 
            2 2 2 5 2 2 5 2 
            . 2 5 2 2 2 2 . 
            . . 2 2 5 2 . . 
            . . . 2 2 . . . 
            `, SpriteKind.Fruit)
    }
    item.x = randint(10, 150)
    item.y = 0
    item.vy = (fallSpeed + randint(0, 25)) * (slowMo ? 0.4 : 1)
    item.setFlag(SpriteFlag.AutoDestroy, true)
}
function checkLevel () {
    if (info.score() >= level * 15) {
        level += 1
        fallSpeed += 10
        spawnGap = Math.max(400, spawnGap - 70)
        scene.setBackgroundImage(makeBackground(level))
        bunny.sayText("Level " + level + "!", 900, false)
        pop(zhJia)
        music.powerUp.play()
    }
}
// ---- 特殊物品 ----
sprites.onOverlap(SpriteKind.Player, SpriteKind.Shield, function (sprite, otherSprite) {
    otherSprite.destroy(effects.confetti, 150)
    music.magicWand.play()
    shieldUntil = game.runtime() + 5000
    sprite.startEffect(effects.rings, 5000)
    sprite.sayText("靠腰!", 800, false)
})
let dustLimit = 0
let roll = 0
let hurtUntil = 0
let shieldUntil = 0
let p: Sprite = null
let kinds: number[] = []
let clouds: number[][] = []
let t = 0
let slowUntil = 0
let bunny: Sprite = null
let bunnyL: Image = null
let bunnyR: Image = null
let heartPop: Image = null
let zhJia: Image = null
let zhHao: Image = null
let skies: number[] = []
let level = 0
let spawnGap = 0
let fallSpeed = 0
let bands: number[] = []
let bg: Image = null
let slowMo = false
let combo = 0
fallSpeed = 45
spawnGap = 800
level = 1
// 藍天、日落、紫色、夜晚
skies = [
9,
3,
11,
12
]
// ---- 呈現像素化效果的繁體中文字元影像 (12x12) ----
zhHao = img`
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
    `
zhJia = img`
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
    `
heartPop = img`
    . 2 2 . 2 2 . 
    2 2 2 2 2 2 2 
    2 2 2 2 2 2 2 
    . 2 2 2 2 2 . 
    . . 2 2 2 . . 
    . . . 2 . . . 
    `
// ---- 兔子（帶有尾巴，因此可以辨別其朝向） ----
bunnyR = img`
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
    `
bunnyL = bunnyR.clone()
bunnyL.flipX()
scene.setBackgroundImage(makeBackground(1))
info.setScore(0)
info.setLife(3)
bunny = sprites.create(bunnyR, SpriteKind.Player)
bunny.setPosition(80, 100)
bunny.setStayInScreen(true)
controller.moveSprite(bunny, 110, 0)
// ---- 初始螢幕 game ----
game.splash("開始咯！", "記錄: " + info.highScore() + "  -  按 A")
// ---- 物品生成循環（生成率隨等級提升而增加） ----
forever(function () {
    spawnItem()
    pause(spawnGap)
})
// ---- 限速期滿 ----
game.onUpdateInterval(200, function () {
    if (slowMo && game.runtime() > slowUntil) {
        slowMo = false
        scaleSpeeds(2.5)
    }
})
