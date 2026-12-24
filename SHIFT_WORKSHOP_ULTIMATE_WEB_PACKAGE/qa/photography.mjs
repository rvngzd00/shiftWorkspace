import fs from 'node:fs/promises'
import sharp from 'sharp'
import photos from '../assets/photography.json' with { type: 'json' }

// Run from qa with a local directory of licensed JPEGs named by scene.
const dir = process.argv[2]
if (!dir) throw Error('Provide the directory of source JPEGs')
for (const [name, photo] of Object.entries(photos)) {
  const img = sharp(dir + '/' + name + '.jpg')
  const { width, height } = await img.metadata()
  photo.outputs = []
  const hero = ['silver', 'machine', 'tail'].includes(name)
  for (const w of hero ? [160, 640, 1080, 1600, 2160] : [240, 480, 960, 1536]) {
    const path = 'web/public/photos/' + name + '-' + w + '.webp'
    const result = await img
      .clone()
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: w <= 240 ? 76 : 84 })
      .toFile('../' + path)
    photo.outputs.push({
      path,
      width: result.width,
      height: result.height,
      bytes: result.size,
    })
  }
  console.log(
    name,
    width,
    height,
    photo.outputs.map((o) => o.bytes),
  )
}
await fs.writeFile(
  '../assets/photography.json',
  JSON.stringify(photos, null, 2) + '\n',
)
