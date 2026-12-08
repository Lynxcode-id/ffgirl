const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas')
const path = require('path')
const fs = require('fs')

const ASSETS_DIR = path.join(__dirname, 'assets')

const ASSETS = {
  font: path.join(ASSETS_DIR, 'fonts', 'TeutonNormal.otf'),
}

const LOBBY_COUNT = 17

function getLobbyPath(num) {
  return path.join(ASSETS_DIR, 'lobby', `${num}.jpg`)
}

/**
 * Setiap lobby FF girl (1-17) punya pose/crop beda-beda, jadi posisi bar
 * namanya ikut geser per foto. Semua 17 kotak di bawah ini dikalibrasi
 * manual (mode debug) langsung di atas tiap foto asli, canvas 736x1308.
 * a=top, b=bottom, c=left, d=right dari area aman nama (sudah di dalam
 * garis miring kiri-kanan bar, jadi teks gak akan nabrak).
 */
const boxes = {
  1:  { a: 1021, b: 1058, c: 310, d: 485 },
  2:  { a: 1016, b: 1045, c: 330, d: 510 },
  3:  { a: 1016, b: 1045, c: 300, d: 455 },
  4:  { a: 1016, b: 1045, c: 280, d: 435 },
  5:  { a: 1016, b: 1045, c: 345, d: 495 },
  6:  { a: 1016, b: 1045, c: 345, d: 495 },
  7:  { a: 1016, b: 1045, c: 300, d: 450 },
  8:  { a: 1016, b: 1045, c: 345, d: 550 },
  9:  { a: 1016, b: 1045, c: 345, d: 535 },
  10: { a: 1016, b: 1045, c: 315, d: 550 },
  11: { a: 1016, b: 1045, c: 345, d: 515 },
  12: { a: 1016, b: 1045, c: 300, d: 435 },
  13: { a: 1016, b: 1045, c: 310, d: 460 },
  14: { a: 1016, b: 1045, c: 310, d: 480 },
  15: { a: 1016, b: 1045, c: 265, d: 490 },
  16: { a: 1016, b: 1045, c: 325, d: 535 },
  17: { a: 1016, b: 1045, c: 315, d: 445 },
}

const config = {
  canvas: { width: 736, height: 1308 },
  username: {
    maxFontSize: 40,
    minFontSize: 14,
    maxChars: 20,
    paddingX: 8, // jarak aman dari tepi kotak, biar teks ga nempel/kepotong garis miring bar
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

/**
 * Cari ukuran font terbesar yang masih muat di dalam box (lebar & tinggi),
 * lalu kalau di ukuran minimum pun masih kepanjangan, baru dipotong (…).
 * Hasilnya: nama pendek tetap besar & jelas, nama panjang otomatis
 * mengecil secukupnya, tapi tidak pernah keluar dari batas kotak.
 */
function fitText(ctx, rawName, box, cfg) {
  const boxW = box.d - box.c - cfg.paddingX * 2
  const boxH = box.b - box.a

  let name = String(rawName || 'Player').trim().slice(0, cfg.maxChars)
  if (!name) name = 'Player'

  let size = cfg.maxFontSize
  const maxSizeByHeight = Math.floor(boxH * 0.72)
  if (size > maxSizeByHeight) size = maxSizeByHeight

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const widthAt = (s) => {
    ctx.font = `700 ${s}px TeutonNormal`
    return ctx.measureText(name).width
  }

  while (size > cfg.minFontSize && widthAt(size) > boxW) {
    size -= 1
  }

  // Kalau di ukuran minimum masih kepanjangan, potong teksnya pelan-pelan
  // sampai muat, baru kasih tanda "…" supaya tetap presisi di dalam kotak.
  if (widthAt(cfg.minFontSize) > boxW) {
    size = cfg.minFontSize
    while (name.length > 1 && widthAt(size) > boxW) {
      name = name.slice(0, -1)
      ctx.font = `700 ${size}px TeutonNormal`
      if (ctx.measureText(name + '…').width <= boxW) {
        name = name + '…'
        break
      }
    }
  }

  ctx.font = `700 ${size}px TeutonNormal`
  return { name, size, width: ctx.measureText(name).width }
}

function drawUsername(ctx, username, lobbyNum, cfg) {
  const box = getBox(lobbyNum)
  const { name, size, width } = fitText(ctx, username, box, cfg)

  const cx = box.centerX ?? (box.c + (box.d - box.c) / 2)
  const cy = box.a + (box.b - box.a) / 2

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${size}px TeutonNormal`

  // outline gelap dulu biar teks tetap kebaca di background apa pun,
  // baru isi putih-krem di atasnya — gaya "nametag" seperti referensi.
  ctx.lineJoin = 'round'
  ctx.miterLimit = 2
  ctx.lineWidth = Math.max(4, Math.round(size * 0.14))
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'
  ctx.strokeText(name, cx, cy)

  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 6
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 3
  ctx.fillStyle = '#FFF8E7'
  ctx.fillText(name, cx, cy)
  ctx.restore()

  return { name, size, width, box }
}

function drawDebugSafeZone(ctx, box, fit) {
  const x = box.c
  const y = box.a
  const w = box.d - box.c
  const h = box.b - box.a
  const cx = box.centerX ?? x + w / 2
  const cy = y + h / 2

  ctx.save()
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(255, 0, 0, 0.9)'
  ctx.strokeRect(x, y, w, h)

  ctx.font = 'bold 26px TeutonNormal'
  ctx.fillStyle = 'rgba(255, 0, 0, 0.9)'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText(`box ${w}x${h} | font ${fit.size}px`, x, y - 34)

  ctx.strokeStyle = 'rgba(255, 220, 0, 0.85)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(cx - 16, cy)
  ctx.lineTo(cx + 16, cy)
  ctx.moveTo(cx, cy - 16)
  ctx.lineTo(cx, cy + 16)
  ctx.stroke()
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
