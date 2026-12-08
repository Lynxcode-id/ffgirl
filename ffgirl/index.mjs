// Entry point ESM — tinggal bungkus implementasi CJS di index.cjs,
// jadi logicnya cuma ditulis sekali tapi bisa dipakai dari import maupun require.
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const ffgirl = require('./index.cjs')

export default ffgirl
export const generateFFGirl = ffgirl.generateFFGirl
export const config = ffgirl.config
export const boxes = ffgirl.boxes
