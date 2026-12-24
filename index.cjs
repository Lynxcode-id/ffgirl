const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas')
const path = require('path')
const fs = require('fs')

const ASSETS_DIR = path.join(__dirname, 'assets')

const ASSETS = {
  font: path.join(ASSETS_DIR, 'fonts', 'TeutonNormal.otf'),
}

const LOBBY_COUNT = 37

function getLobbyPath(num) {
  return path.join(ASSETS_DIR, 'lobby', `${num}.jpg`)
}

/**
 * Setiap lobby FF girl (1-37) punya pose/crop beda-beda, jadi posisi bar
 * namanya ikut geser per foto. Semua 37 kotak dikalibrasi langsung di atas
 * tiap foto asli (canvas 736x1308), ukurannya diukur dari pixel foto.
 *   a = garis atas bar nama,  b = garis bawah bar nama
 *   c = tepi kanan ikon bendera,  d = tepi kiri badge rank / garis miring kanan
 * Teks dipusatkan tepat di tengah kotak ini (horizontal & vertikal).
 */
const boxes = {
  1:  { a: 1014, b: 1068, c: 265, d: 517 },
  2:  { a: 1014, b: 1069, c: 284, d: 480 },
  3:  { a: 1014, b: 1067, c: 245, d: 496 },
  4:  { a: 1014, b: 1068, c: 235, d: 485 },
  5:  { a: 1014, b: 1068, c: 280, d: 531 },
  6:  { a: 1014, b: 1068, c: 259, d: 505 },
  7:  { a: 1012, b: 1066, c: 237, d: 488 },
  8:  { a: 1014, b: 1068, c: 269, d: 492 },
  9:  { a: 1012, b: 1066, c: 281, d: 510 },
  10: { a: 1012, b: 1070, c: 274, d: 515 },
  11: { a: 1014, b: 1068, c: 281, d: 508 },
  12: { a: 1014, b: 1068, c: 240, d: 491 },
  13: { a: 1014, b: 1068, c: 248, d: 503 },
  14: { a: 1013, b: 1067, c: 256, d: 505 },
  15: { a: 1014, b: 1069, c: 227, d: 448 },
  16: { a: 1012, b: 1070, c: 283, d: 515 },
  17: { a: 1014, b: 1067, c: 261, d: 513 },
  18: { a: 1015.5, b: 1070.5, c: 251, d: 503 },
  19: { a: 1017.5, b: 1071.5, c: 275, d: 526 },
  20: { a: 1015.5, b: 1068.5, c: 271, d: 493 },
  21: { a: 1017.5, b: 1071.5, c: 278, d: 502 },
  22: { a: 1013.5, b: 1068.5, c: 269, d: 518 },
  23: { a: 1014.5, b: 1068.5, c: 271, d: 518 },
  24: { a: 1014.5, b: 1069.5, c: 263, d: 512 },
  25: { a: 1013.5, b: 1067.5, c: 259, d: 508 },
  26: { a: 1016.5, b: 1071.5, c: 276, d: 502 },
  27: { a: 1014.5, b: 1068.5, c: 254, d: 501 },
  28: { a: 1014.5, b: 1067.5, c: 282, d: 503 },
  29: { a: 1015.5, b: 1069.5, c: 258, d: 505 },
  30: { a: 1014.5, b: 1068.5, c: 293, d: 515 },
  31: { a: 1014.5, b: 1068.5, c: 259, d: 508 },
  32: { a: 1014.5, b: 1069.5, c: 265, d: 488 },
  33: { a: 1017.5, b: 1071.5, c: 251, d: 502 },
  34: { a: 1015.5, b: 1069.5, c: 305, d: 552 },
  35: { a: 1014.5, b: 1068.5, c: 254, d: 500 },
  36: { a: 1015.5, b: 1069.5, c: 258, d: 504 },
  37: { a: 1016.5, b: 1070.5, c: 322, d: 547 },
}

const config = {
  canvas: { width: 736, height: 1308 },
  username: {
    maxFontSize: 32,
    minFontSize: 14,
    maxChars: 20,
    paddingX: 14,
  },
  debug: false,
}

function loadFont() {
  if (!fs.existsSync(ASSETS.font)) {
    throw new Error(`Font tidak ditemukan: ${ASSETS.font}`)
  }
  GlobalFonts.registerFromPath(ASSETS.font, 'TeutonNormal')
}

function getBox(lobbyNum) {
  const box = boxes[lobbyNum]
  if (!box) throw new Error(`Kalibrasi box untuk lobby ${lobbyNum} belum ada`)
  return box
}

const FONT_FAMILY = 'TeutonNormal'

function setFont(ctx, size) {
  ctx.font = `${size}px ${FONT_FAMILY}`
}

const EMOJI_RE = /[\p{Extended_Pictographic}\u200d\ufe0f\u{1F3FB}-\u{1F3FF}]+/gu
const CONTROL_RE = /[\u0000-\u001f\u007f]+/g

function cleanName(raw) {
  return String(raw ?? '')
    .replace(EMOJI_RE, '')
    .replace(CONTROL_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Pakai ukuran font terbesar (maxFontSize, sesuai contoh in-game) selama
 * masih muat di antara bendera dan badge rank. Nama panjang mengecil
 * secukupnya; di ukuran minimum baru dipotong dengan "…".
 */
function fitText(ctx, rawName, box, cfg) {
  const zoneW = box.d - box.c - cfg.paddingX * 2
  const zoneH = box.b - box.a

  // Font game tidak punya glyph emoji (lebarnya jadi "hantu" dan nama geser dari
  // tengah), jadi emoji & karakter kontrol dibuang sebelum diukur.
  let name = cleanName(rawName).slice(0, cfg.maxChars).trim()
  if (!name) name = 'Player'

  let size = Math.min(cfg.maxFontSize, Math.floor(zoneH * 0.7))

  const inkWidth = (s, text) => {
    setFont(ctx, s)
    const m = ctx.measureText(text)
    const l = m.actualBoundingBoxLeft
    const r = m.actualBoundingBoxRight
    return Number.isFinite(l) && Number.isFinite(r) ? l + r : m.width
  }

  while (size > cfg.minFontSize && inkWidth(size, name) > zoneW) size -= 1

  if (inkWidth(size, name) > zoneW) {
    while (name.length > 1 && inkWidth(size, name + '…') > zoneW) {
      name = name.slice(0, -1).trimEnd()
    }
    name = name + '…'
  }

  setFont(ctx, size)
  return { name, size, width: ctx.measureText(name).width }
}

/**
 * Titik gambar supaya bentuk glyph (bukan kotak em) tepat di tengah bar:
 * horizontal pakai batas kiri-kanan tinta, vertikal pakai tinggi huruf
 * ascender "d" dari baseline sehingga semua nama sejajar di tengah bar.
 */
function getAnchor(ctx, name, size, box) {
  const zoneCX = box.centerX ?? (box.c + box.d) / 2
  const zoneCY = (box.a + box.b) / 2

  setFont(ctx, size)
  const m = ctx.measureText(name)
  const l = Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0
  const r = Number.isFinite(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width
  const asc = ctx.measureText('d').actualBoundingBoxAscent || size * 0.72

  return {
    x: zoneCX + (l - r) / 2,
    y: zoneCY + asc / 2,
    cx: zoneCX,
    cy: zoneCY,
  }
}

function drawUsername(ctx, username, lobbyNum, cfg) {
  const box = getBox(lobbyNum)
  const { name, size, width } = fitText(ctx, username, box, cfg)
  const pos = getAnchor(ctx, name, size, box)

  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  setFont(ctx, size)

  const m = ctx.measureText(name)
  const inkL = pos.x - (Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0)
  const inkR = pos.x + (Number.isFinite(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width)

  const grad = ctx.createLinearGradient(inkL, pos.cy, inkR, pos.cy)
  grad.addColorStop(0.0, '#FFFDE7')
  grad.addColorStop(0.35, '#FFE57F')
  grad.addColorStop(0.7, '#FFB300')
  grad.addColorStop(1.0, '#FF8F00')

  ctx.shadowColor = 'rgba(0,0,0,0.7)'
  ctx.shadowBlur = 3
  ctx.shadowOffsetX = 1
  ctx.shadowOffsetY = 2
  ctx.fillStyle = grad
  ctx.fillText(name, pos.x, pos.y)
  ctx.restore()

  return { name, size, width, box, pos }
}

function drawDebugSafeZone(ctx, box, fit) {
  const x = box.c
  const y = box.a
  const w = box.d - box.c
  const h = box.b - box.a
  const { cx, cy } = fit.pos

  ctx.save()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(255, 0, 0, 0.9)'
  ctx.strokeRect(x, y, w, h)

  ctx.strokeStyle = 'rgba(0, 255, 255, 0.9)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(cx, y - 8)
  ctx.lineTo(cx, y + h + 8)
  ctx.moveTo(x - 8, cy)
  ctx.lineTo(x + w + 8, cy)
  ctx.stroke()

  setFont(ctx, 22)
  ctx.fillStyle = 'rgba(255, 0, 0, 0.9)'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(`box ${w}x${h} | font ${fit.size}px`, x, y - 12)
  ctx.restore()
}

async function generateFFGirl({ username = 'Player', lobby = null, outputDir = './', debug = false } = {}) {
  loadFont()

  const lobbyNum = lobby
    ? Math.max(1, Math.min(Number(lobby), LOBBY_COUNT))
    : Math.floor(Math.random() * LOBBY_COUNT) + 1

  const lobbyPath = getLobbyPath(lobbyNum)
  if (!fs.existsSync(lobbyPath)) {
    throw new Error(`Lobby ${lobbyNum} tidak ditemukan: ${lobbyPath}`)
  }

  const { width, height } = config.canvas
  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d')

  const lobbyImg = await loadImage(lobbyPath)
  ctx.drawImage(lobbyImg, 0, 0, width, height)

  const fit = drawUsername(ctx, username, lobbyNum, config.username)

  if (debug || config.debug) drawDebugSafeZone(ctx, fit.box, fit)

  const buffer = await canvas.encode('jpeg', 100)

  const outputFolder = path.join(outputDir, 'ffgirl')
  if (!fs.existsSync(outputFolder)) fs.mkdirSync(outputFolder, { recursive: true })

  const safeName = fit.name.replace(/[\\/:*?"<>|]+/g, '_')
  const outputPath = path.join(outputFolder, `${safeName}-${lobbyNum}.jpg`)
  fs.writeFileSync(outputPath, buffer)

  return {
    status: 'success',
    code: 200,
    username: fit.name,
    fontSize: fit.size,
    lobby: lobbyNum,
    result: outputPath,
  }
}

module.exports = generateFFGirl
module.exports.generateFFGirl = generateFFGirl
module.exports.config = config
module.exports.boxes = boxes
