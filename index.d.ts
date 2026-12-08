export interface GenerateFFGirlOptions {
  /** Nama player, maks 20 karakter, auto-fit di zona nama (font 32px, mengecil kalau panjang). Default: "Player" */
  username?: string
  /** Nomor lobby 1-17. Kosongin = dipilih random. */
  lobby?: number
  /** Folder output file JPG. Default: "./" */
  outputDir?: string
  /** Gambar kotak zona nama + garis tengah buat kalibrasi posisi. Default: false */
  debug?: boolean
}

export interface GenerateFFGirlResult {
  status: 'success'
  code: 200
  username: string
  fontSize: number
  lobby: number
  result: string
}

export interface FFGirlBox {
  /** Garis atas bar nama */
  a: number
  /** Garis bawah bar nama */
  b: number
  /** Tepi kanan ikon bendera */
  c: number
  /** Tepi kiri badge rank / garis miring kanan */
  d: number
  /** Opsional: paksa titik tengah horizontal */
  centerX?: number
}

export interface FFGirlConfig {
  canvas: { width: number; height: number }
  username: {
    maxFontSize: number
    minFontSize: number
    maxChars: number
    paddingX: number
  }
  debug: boolean
}

declare function generateFFGirl(
  options?: GenerateFFGirlOptions
): Promise<GenerateFFGirlResult>

declare namespace generateFFGirl {
  export { generateFFGirl }
  export const config: FFGirlConfig
  export const boxes: Record<number, FFGirlBox>
}

export { generateFFGirl }
export const config: FFGirlConfig
export const boxes: Record<number, FFGirlBox>
export default generateFFGirl
