// Generate PNG icons from scratch using pure node
// Since we don't have sharp/canvas in node, we'll create minimal valid PNGs
// Using a different approach - create SVG and convert

import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const publicDir = join(__dirname, '..', 'public', 'icons')

mkdirSync(publicDir, { recursive: true })

// Create a proper SVG for the icons
const svgContent = (size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E8C96A"/>
      <stop offset="100%" stop-color="#C9A84C"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.2}" fill="#0A0A0A"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size * 0.4}" fill="#111111"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size * 0.38}" fill="none" stroke="#C9A84C" stroke-width="${size * 0.015}" opacity="0.4"/>
  <text x="${size/2}" y="${size * 0.68}" font-family="Georgia,serif" font-size="${size * 0.5}" font-weight="900" fill="url(#g)" text-anchor="middle">D</text>
</svg>`

writeFileSync(join(publicDir, 'icon-192.svg'), svgContent(192))
writeFileSync(join(publicDir, 'icon-512.svg'), svgContent(512))

console.log('SVG icons created. For PNG, copy SVG content to PNG manually or use a converter.')
console.log('Icons directory:', publicDir)
