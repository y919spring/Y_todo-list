// Generates a placeholder icon PNG
// Run once: node scripts/make-icon.js
const fs = require('fs')

// 1x1 pixel dark-green PNG placeholder
// Replace assets/icon.png with your own 256x256 PNG for a real icon
const base64Png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
fs.writeFileSync('assets/icon.png', Buffer.from(base64Png, 'base64'))
console.log('Created assets/icon.png placeholder. Replace with a real 256x256 PNG.')
