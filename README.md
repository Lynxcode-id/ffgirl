# ffgirl

Fake Free Fire lobby card generator. Nama player ditulis di bar nama lobby
dengan gaya kuning-emas seperti in-game, **tepat di tengah bar**, ukuran font
**32px**, dan auto-fit kalau namanya panjang.

- 37 background lobby FF girl, tiap foto punya kalibrasi posisi sendiri
- ESM **dan** CJS (`import` maupun `require`), tipe TypeScript sudah dibundel
- Cocok untuk bot WhatsApp, bot Telegram, website/API, dan script biasa
- Output berupa file JPG 736x1308

Dibuat oleh: **Lynx Decode**
Repo: https://github.com/Lynxcode-id/ffgirl

## Daftar isi

- [Install](#install)
- [Pemakaian dasar](#pemakaian-dasar)
- [Parameter](#parameter)
- [Hasil yang dikembalikan](#hasil-yang-dikembalikan)
- [Contoh plugin bot WhatsApp](#contoh-plugin-bot-whatsapp)
- [Contoh bot Telegram](#contoh-bot-telegram)
- [Contoh website / REST API](#contoh-website--rest-api)
- [Properti tambahan (config & boxes)](#properti-tambahan-config--boxes)
- [Cara kerja nama di bar](#cara-kerja-nama-di-bar)
- [Kalibrasi 37 template](#kalibrasi-37-template)
- [Troubleshooting](#troubleshooting)
- [Changelog](#changelog)
- [License](#license)

## Install

```bash
npm install ffgirl
```

Syarat: Node.js >= 18. Dependensi `@napi-rs/canvas` ikut terpasang otomatis
(tidak perlu install library sistem seperti Cairo).

## Pemakaian dasar

### CommonJS (`require`)

```javascript
const generateFFGirl = require('ffgirl')
// atau: const { generateFFGirl } = require('ffgirl')

;(async () => {
  const result = await generateFFGirl({
    username: 'lynx decode',
    lobby: 2,        // 1-37, kosongin = random
    outputDir: './', // folder induk output
  })

  console.log(result)
})()
```

### ES Module (`import`)

```javascript
import generateFFGirl from 'ffgirl'
// atau: import { generateFFGirl } from 'ffgirl'

const result = await generateFFGirl({
  username: 'lynx decode',
  lobby: 2,
})

console.log(result)
```

### TypeScript

```typescript
import generateFFGirl, { type GenerateFFGirlResult } from 'ffgirl'

const res: GenerateFFGirlResult = await generateFFGirl({ username: 'lynx decode' })
console.log(res.result)
```

## Parameter

| Parameter   | Tipe    | Wajib | Default | Keterangan |
|-------------|---------|-------|---------|------------|
| `username`  | string  | Tidak | `Player` | Nama player, maks 20 karakter. Kosong jadi `Player`. Auto-fit di zona nama |
| `lobby`     | number  | Tidak | random  | Nomor lobby 1-37. Di luar rentang dipaksa ke 1 atau 37 |
| `outputDir` | string  | Tidak | `./`    | Folder induk. File disimpan di subfolder `ffgirl/` di dalamnya |
| `debug`     | boolean | Tidak | `false` | Gambar kotak zona nama + garis tengah untuk kalibrasi posisi |

## Hasil yang dikembalikan

```javascript
{
  status: 'success',
  code: 200,
  username: 'lynx decode', // nama final (bisa terpotong kalau kepanjangan)
  fontSize: 32,            // ukuran font yang dipakai (14-32)
  lobby: 2,                // nomor lobby yang dipakai
  result: './ffgirl/lynx decode-2.jpg' // path file JPG
}
```

Lokasi file: `<outputDir>/ffgirl/<username>-<lobby>.jpg`. Karakter terlarang di
nama file (`\ / : * ? " < > |`) otomatis diganti `_`. Kalau terjadi error
(lobby tidak ketemu, font hilang), fungsi melempar `Error`, jadi bungkus
dengan `try/catch`.

## Contoh plugin bot WhatsApp

Contoh di bawah untuk bot berbasis handler plugin (gaya ERINE-AI / Baileys
fork). Fungsi seperti `m.wait()`, `handler.limit`, dan `handler.register`
adalah bagian dari framework bot kamu, sesuaikan dengan struktur botmu.
Intinya: panggil `generateFFGirl`, baca file hasilnya jadi buffer, kirim
sebagai gambar, lalu hapus file sementara.

### Plugin versi ESM (`import`)

Simpan misalnya sebagai `plugins/maker-ffgirl.js` (project dengan
`"type": "module"`).

```javascript
import { readFile, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { generateFFGirl } from 'ffgirl'

const handler = async (m, { conn, args }) => {
  const username = (args || []).join(' ').trim() || 'Player'

  await m.wait()
  const res = await generateFFGirl({ username, outputDir: tmpdir() })
  const buffer = await readFile(res.result)

  await conn.sendMessage(m.chat, {
    image: buffer,
    mimetype: 'image/jpeg',
    caption: `👤 ${res.username}\n🎮 Lobby ${res.lobby}`
  }, { quoted: m })

  await unlink(res.result).catch(() => {})
}

handler.help = ['ffgirl2 <nama>']
handler.tags = ['maker']
handler.command = /^(ffgirl2)$/i
handler.limit = true
handler.register = true
handler.wait = true

export default handler
```

### Plugin versi CJS (`require`)

Untuk bot yang masih memakai CommonJS (tanpa `"type": "module"`).

```javascript
const { readFile, unlink } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { generateFFGirl } = require('ffgirl')

const handler = async (m, { conn, args }) => {
  const username = (args || []).join(' ').trim() || 'Player'

  await m.wait()
  const res = await generateFFGirl({ username, outputDir: tmpdir() })
  const buffer = await readFile(res.result)

  await conn.sendMessage(m.chat, {
    image: buffer,
    mimetype: 'image/jpeg',
    caption: `👤 ${res.username}\n🎮 Lobby ${res.lobby}`
  }, { quoted: m })

  await unlink(res.result).catch(() => {})
}

handler.help = ['ffgirl2 <nama>']
handler.tags = ['maker']
handler.command = /^(ffgirl2)$/i
handler.limit = true
handler.register = true
handler.wait = true

module.exports = handler
```

### Plugin dengan pilihan lobby (ESM)

Format perintah: `.ffgirl2 nama|lobby`, contoh `.ffgirl2 lynx decode|5`.
Nomor lobby opsional; kalau kosong atau salah, dipilih random.

```javascript
import { readFile, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { generateFFGirl } from 'ffgirl'

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(`Contoh: ${usedPrefix + command} lynx decode|5\nLobby 1-37 (opsional)`)
  }

  const [rawName, rawLobby] = text.split('|').map((v) => v.trim())
  const lobbyNum = Number(rawLobby)
  const lobby = Number.isInteger(lobbyNum) && lobbyNum >= 1 && lobbyNum <= 37 ? lobbyNum : undefined

  await m.wait()

  let file
  try {
    const res = await generateFFGirl({ username: rawName || 'Player', lobby, outputDir: tmpdir() })
    file = res.result
    await conn.sendMessage(m.chat, {
      image: await readFile(file),
      mimetype: 'image/jpeg',
      caption: `👤 ${res.username}\n🎮 Lobby ${res.lobby}`
    }, { quoted: m })
  } finally {
    if (file) await unlink(file).catch(() => {})
  }
}

handler.help = ['ffgirl2 <nama>|<lobby>']
handler.tags = ['maker']
handler.command = /^(ffgirl2)$/i
handler.limit = true
handler.register = true
handler.wait = true

export default handler
```

Versi CJS-nya sama persis, tinggal ganti tiga `import` di atas dengan
`require` seperti contoh plugin CJS sebelumnya dan `export default handler`
dengan `module.exports = handler`.

> Kalau project botmu ESM tapi plugin lain memakai `require`, pakai
> `import { createRequire } from 'node:module'` lalu
> `const require = createRequire(import.meta.url)`.

## Contoh bot Telegram

Memakai [grammY](https://grammy.dev) (`npm i grammy`).

### ESM

```javascript
import { Bot, InputFile } from 'grammy'
import { unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { generateFFGirl } from 'ffgirl'

const bot = new Bot(process.env.BOT_TOKEN)

bot.command('ffgirl', async (ctx) => {
  const username = ctx.match.trim() || 'Player'
  const res = await generateFFGirl({ username, outputDir: tmpdir() })

  await ctx.replyWithPhoto(new InputFile(res.result), {
    caption: `👤 ${res.username}\n🎮 Lobby ${res.lobby}`,
  })

  await unlink(res.result).catch(() => {})
})

bot.start()
```

### CJS

```javascript
const { Bot, InputFile } = require('grammy')
const { unlink } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { generateFFGirl } = require('ffgirl')

const bot = new Bot(process.env.BOT_TOKEN)

bot.command('ffgirl', async (ctx) => {
  const username = ctx.match.trim() || 'Player'
  const res = await generateFFGirl({ username, outputDir: tmpdir() })

  await ctx.replyWithPhoto(new InputFile(res.result), {
    caption: `👤 ${res.username}\n🎮 Lobby ${res.lobby}`,
  })

  await unlink(res.result).catch(() => {})
})

bot.start()
```

## Contoh website / REST API

Endpoint Express yang mengembalikan gambar langsung (`npm i express`).
Karena nama dari user, selalu batasi panjang dan hapus file sementaranya.

### ESM

```javascript
import express from 'express'
import { tmpdir } from 'node:os'
import { unlink } from 'node:fs/promises'
import { generateFFGirl } from 'ffgirl'

const app = express()

// GET /ffgirl?name=lynx%20decode&lobby=5
app.get('/ffgirl', async (req, res) => {
  try {
    const out = await generateFFGirl({
      username: String(req.query.name || 'Player'),
      lobby: req.query.lobby ? Number(req.query.lobby) : undefined,
      outputDir: tmpdir(),
    })

    res.type('image/jpeg')
    res.sendFile(out.result, () => unlink(out.result).catch(() => {}))
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message })
  }
})

app.listen(3000)
```

### CJS

```javascript
const express = require('express')
const { tmpdir } = require('node:os')
const { unlink } = require('node:fs/promises')
const { generateFFGirl } = require('ffgirl')

const app = express()

app.get('/ffgirl', async (req, res) => {
  try {
    const out = await generateFFGirl({
      username: String(req.query.name || 'Player'),
      lobby: req.query.lobby ? Number(req.query.lobby) : undefined,
      outputDir: tmpdir(),
    })

    res.type('image/jpeg')
    res.sendFile(out.result, () => unlink(out.result).catch(() => {}))
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message })
  }
})

app.listen(3000)
```

## Properti tambahan (config & boxes)

Selain fungsi utama, package mengekspor dua objek untuk keperluan kalibrasi:

```javascript
import generateFFGirl, { config, boxes } from 'ffgirl'
// CJS: const { config, boxes } = require('ffgirl')

console.log(config.username.maxFontSize) // 32
console.log(boxes[7])                    // { a: 1012, b: 1066, c: 237, d: 488 }
```

`config`:

| Properti | Default | Keterangan |
|----------|---------|------------|
| `canvas.width` / `canvas.height` | 736 / 1308 | Ukuran gambar output |
| `username.maxFontSize` | 32 | Ukuran font terbesar (sesuai in-game) |
| `username.minFontSize` | 14 | Ukuran font terkecil sebelum nama dipotong |
| `username.maxChars` | 20 | Batas panjang nama |
| `username.paddingX` | 14 | Jarak aman teks ke bendera dan badge |
| `debug` | false | Selalu gambar kotak debug kalau `true` |

Mengubah `config` berlaku global untuk semua pemanggilan berikutnya.

## Cara kerja nama di bar

- Ukuran font default **32px** (sama dengan tampilan asli in-game), tidak
  dibatasi tinggi kotak, jadi tidak kekecilan.
- Teks dipusatkan tepat di tengah **zona nama**, yaitu ruang di antara ikon
  bendera (kiri) dan badge rank / garis miring (kanan). Horizontal dihitung
  dari batas kiri-kanan bentuk huruf, vertikal dari tinggi huruf `d`
  terhadap baseline, jadi semua nama sejajar di tengah bar.
- Warna: gradasi horizontal krem `#FFFDE7` → kuning `#FFE57F` → emas
  `#FFB300` → oranye `#FF8F00` mengikuti lebar teks, tanpa outline, dengan
  shadow halus.
- Nama panjang mengecil sedikit demi sedikit sampai muat di zona (minimum
  14px). Kalau di ukuran minimum masih kepanjangan baru dipotong dan diberi
  `…`, jadi tidak pernah menabrak bendera atau badge.

## Kalibrasi 37 template

Posisi bar nama **beda-beda di tiap foto** (tergantung pose karakter &
crop), jadi setiap lobby punya kalibrasi `boxes[nomor]` sendiri di
`index.cjs`:

| Field | Arti |
|-------|------|
| `a` | garis atas bar nama |
| `b` | garis bawah bar nama |
| `c` | tepi kanan ikon bendera |
| `d` | tepi kiri badge rank / garis miring kanan |
| `centerX` | opsional, paksa titik tengah horizontal |

Menambah lobby baru:

1. Taruh gambar 736x1308 di `assets/lobby/<nomor>.jpg`.
2. Tambahkan `boxes[nomor]` di `index.cjs` dan naikkan `LOBBY_COUNT`.
3. Jalankan dengan `debug: true`. Kotak merah = zona nama, garis cyan = titik
   tengah. Teks harus tepat di perpotongan garis cyan.
4. Geser nilai `a/b/c/d` sampai pas.

## Troubleshooting

| Masalah | Penyebab / solusi |
|---------|-------------------|
| `Cannot find module '@napi-rs/canvas'` | Dependensi belum terpasang. Jalankan `npm install` |
| `Lobby X tidak ditemukan` | File `assets/lobby/X.jpg` hilang. Pastikan folder `assets` ikut ter-deploy |
| `Font tidak ditemukan` | `assets/fonts/TeutonNormal.otf` hilang dari paket |
| Nama kepotong dengan `…` | Nama terlalu panjang untuk zona lobby itu. Pendekkan nama |
| Posisi teks meleset di satu lobby | Cek dengan `debug: true` lalu sesuaikan `boxes[nomor]` |
| `ERR_REQUIRE_ESM` / `require is not defined` | Pakai contoh yang sesuai (ESM atau CJS) dengan `"type"` di `package.json` project kamu |
| File hasil menumpuk di server | Hapus file setelah dikirim (`unlink`), atau pakai `outputDir: os.tmpdir()` |

## Changelog

### 1.2.1
- Lisensi diganti dari MIT ke Apache-2.0 (tambah file `LICENSE` dan `NOTICE`).

### 1.2.0
- Tambah 20 background baru (lobby 18-37), total sekarang 37 lobby.
- Background yang sama persis dengan yang sudah ada tidak dimasukkan lagi
  (dicek per pixel, 20 gambar baru semuanya unik).
- Tiap bar baru dikalibrasi presisi dari pixel foto: garis atas/bawah bar,
  tepi bendera, dan badge rank / garis miring kanan. Lobby tanpa badge rank
  (20, 21, 26, 28, 30, 32, 37)
  dipusatkan terhadap awal garis miring kanan.
- Lobby 33: watermark yang ikut tertanam di dalam bar dibersihkan supaya tidak
  bertabrakan dengan nama.
- Lobby 31: noda gelap kecil di dalam bar dibersihkan.
- Emoji dan karakter kontrol di nama otomatis dibuang. Font game tidak punya
  glyph emoji, jadi sebelumnya nama yang ada emoji-nya bergeser dari tengah.

### 1.1.2
- Font diperbesar ke 32px mengikuti contoh in-game (sebelumnya mentok di 20px).
- Teks dipusatkan presisi di tengah bar untuk ke-17 lobby (sebelumnya
  tergeser ±10px ke atas).
- Kalibrasi ulang semua 17 kotak nama dari ukuran pixel foto asli.
- Gaya teks kuning-emas gradasi (bukan putih lagi), tanpa outline, shadow halus.
- Mode `debug` kini juga menampilkan garis tengah.
- README dilengkapi contoh plugin bot WhatsApp, Telegram, dan website, masing-masing ESM dan CJS.

### 1.1.0
- Auto-fit nama, dukungan ESM + CJS, 17 lobby dengan kalibrasi per foto.

## License

Dilisensikan di bawah **Apache License 2.0**. Lihat file [LICENSE](./LICENSE)
dan [NOTICE](./NOTICE).

Copyright 2026 Lynx Decode (Lynxcode-id).

Ringkasnya: boleh dipakai, dimodifikasi, dan didistribusikan (termasuk untuk
komersial), **dengan syarat** tetap menyertakan teks lisensi, file NOTICE, dan
credit copyright asli, serta menandai perubahan yang dibuat. Menghapus credit
lalu mengaku sebagai pembuat asli melanggar lisensi ini.
