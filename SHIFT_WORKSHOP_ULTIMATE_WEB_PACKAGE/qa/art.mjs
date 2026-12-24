import fs from 'node:fs'
import sharp from 'sharp'
const root = '../assets/generated-concepts/',
  dir = '../assets/generated-concepts/legacy-webp/'
const records = []
for (const file of fs.readdirSync(root).filter((x) => x.endsWith('.png'))) {
  const name = file.split('.')[0],
    image = sharp(root + file),
    { width, height } = await image.metadata()
  const record = {
    name,
    original: file,
    width,
    height,
    kind: 'concept',
    source:
      'OpenAI image_gen, generated in this session for private demonstration',
    brief: '../generation-prompts.md',
    ownerApproved: false,
    outputs: [],
  }
  for (const w of [480, 960, 1536].filter((w) => w <= width)) {
    const path = name + '-' + w + '.webp'
    const result = await image
      .clone()
      .resize(w)
      .webp({ quality: w === 480 ? 82 : 88 })
      .toFile(dir + path)
    record.outputs.push({
      path: 'assets/generated-concepts/legacy-webp/' + path,
      width: w,
      height: result.height,
      bytes: result.size,
    })
  }
  records.push(record)
}
fs.writeFileSync(root + 'manifest.json', JSON.stringify(records, null, 2))
