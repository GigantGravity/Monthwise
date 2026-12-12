// Erzeugt alle PNG-App-Icons aus public/favicon.svg, damit es nur eine Quelle für das Icon gibt.
// Aufruf: npm run icons
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const PUBLIC_DIR = new URL('../public/', import.meta.url)
const RENDER_DENSITY = 600 // hohe Auflösung beim Rastern, damit Rundungen glatt bleiben

const iconSvg = await readFile(new URL('favicon.svg', PUBLIC_DIR), 'utf8')

/** Variante ohne abgerundete Ecken: iOS und Android runden selbst ab */
const fullBleedSvg = iconSvg.replace(/<path id="background"[^>]*\/>/, '<rect id="background" width="512" height="512" fill="#0f172a"/>')

/** Android schneidet maskierbare Icons bis zu 20 % ab: Ring etwas verkleinern */
const maskableSvg = fullBleedSvg.replace(
  /(<rect id="background"[^>]*\/>)([\s\S]*)<\/svg>/,
  '$1<g transform="translate(256 256) scale(0.8) translate(-256 -256)">$2</g></svg>',
)

async function renderPng(svg, fileName, size) {
  const outputPath = fileURLToPath(new URL(fileName, PUBLIC_DIR))
  await sharp(Buffer.from(svg), { density: RENDER_DENSITY }).resize(size, size).png().toFile(outputPath)
  console.log(`✓ ${fileName} (${size}×${size})`)
}

await renderPng(fullBleedSvg, 'apple-touch-icon.png', 180)
await renderPng(iconSvg, 'icon-192.png', 192)
await renderPng(iconSvg, 'icon-512.png', 512)
await renderPng(maskableSvg, 'icon-512-maskable.png', 512)
