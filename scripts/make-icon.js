// Generates a 256x256 army-green PNG icon using only Node.js built-ins
// Run once: node scripts/make-icon.js
const fs = require('fs')
const zlib = require('zlib')

function uint32BE(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n, 0)
  return b
}

function crc32(buf) {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    table[i] = c
  }
  let c = 0xffffffff
  for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type)
  const len = uint32BE(data.length)
  const crc = uint32BE(crc32(Buffer.concat([typeBytes, data])))
  return Buffer.concat([len, typeBytes, data, crc])
}

const W = 256, H = 256

// IHDR
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0)
ihdr.writeUInt32BE(H, 4)
ihdr[8] = 8  // bit depth
ihdr[9] = 2  // RGB
ihdr[10] = ihdr[11] = ihdr[12] = 0

// Scanlines: filter byte 0 + W*3 RGB bytes per row
const row = Buffer.alloc(1 + W * 3)
row[0] = 0  // filter: None
for (let x = 0; x < W; x++) {
  row[1 + x * 3 + 0] = 62   // R — army green
  row[1 + x * 3 + 1] = 79   // G
  row[1 + x * 3 + 2] = 45   // B
}
const rawData = Buffer.concat(Array.from({ length: H }, () => row))
const idat = zlib.deflateSync(rawData)

const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const png = Buffer.concat([
  sig,
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', idat),
  pngChunk('IEND', Buffer.alloc(0))
])

if (!fs.existsSync('assets')) fs.mkdirSync('assets')
fs.writeFileSync('assets/icon.png', png)
console.log('Created 256x256 army-green icon at assets/icon.png')
