# ffgirl

Fake Free Fire lobby card generator — nama auto-fit presisi (tidak pernah kepotong, tidak kekecilan/kebesaran).

Dibuat oleh: **Lynx Decode**
Repo: https://github.com/Lynxcode-id/ffgirl

Mendukung **ESM dan CJS sekaligus** (`import` maupun `require`), sama kayak `iqc-maker` — tinggal pilih sesuai gaya project kamu, tipe TypeScript juga udah dibundel (`index.d.ts`).

## Install

```bash
npm install ffgirl
```

## Pakai (CommonJS — `require`)

```javascript
const generateFFGirl = require('ffgirl')

const result = await generateFFGirl({
  username: 'lynx decode',
  lobby: 2,       // 1-17, kosongin = random
  outputDir: './' // folder output
})

console.log(result)
// {
//   status: 'success',
//   code: 200,
//   username: 'lynx decode',
//   fontSize: 78,
//   lobby: 2,
//   result: './ffgirl/lynx decode-2.jpg'
// }
```

## Pakai (ESM — `import`)

```javascript
import generateFFGirl from 'ffgirl'
// atau: import { generateFFGirl } from 'ffgirl'

const result = await generateFFGirl({
  username: 'lynx decode',
  lobby: 2,
})
```

## Parameter

| Parameter   | Tipe    | Wajib | Default | Keterangan |
|-------------|---------|-------|---------|------------|
| `username`  | string  | Tidak | Player  | Nama player (maks 20 karakter, auto-fit di dalam bar nama) |
| `lobby`     | number  | Tidak | random  | Nomor lobby (1-17) |
| `outputDir` | string  | Tidak | ./      | Folder output file JPG |
| `debug`     | boolean | Tidak | false   | Gambar kotak merah safe-zone buat kalibrasi posisi |

## Cara kerja auto-fit nama

Teks nama dicoba digambar mulai dari ukuran font terbesar, lalu mengecil
sedikit demi sedikit sampai pas muat di dalam bar nama (tidak menyentuh
garis miring di kiri-kanan bar). Kalau nama sangat panjang dan di ukuran
font minimum masih kepanjangan, baru dipotong otomatis dan ditambah `…`
— jadi hasilnya selalu presisi di dalam batas, tidak pernah meluber.

## Catatan soal 17 template

Paket ini memakai 17 background lobby FF girl, dan posisi bar namanya
**beda-beda di tiap foto** (tergantung pose karakter & crop foto), jadi
setiap lobby punya kalibrasi `boxes[nomor]` sendiri-sendiri di
`index.cjs` (bukan satu kotak yang dipakai bareng). Kalau mau nambah
lobby baru, tambahkan file `assets/lobby/<nomor>.jpg` lalu kalibrasi
kotak namanya pakai mode `debug: true` sebelum dipakai.

## License

MIT © lynxdecode
