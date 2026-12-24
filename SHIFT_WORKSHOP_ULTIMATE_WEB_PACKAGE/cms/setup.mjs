import fs from 'node:fs'
import { randomBytes, scryptSync } from 'node:crypto'
const password = randomBytes(20).toString('base64url'),
  salt = randomBytes(16).toString('hex')
const hash = salt + ':' + scryptSync(password, salt, 64).toString('hex')
const env = fs
  .readFileSync('.env.example', 'utf8')
  .replace('ADMIN_HASH=', 'ADMIN_HASH=' + hash)
  .replace('SECURE_COOKIE=true', 'SECURE_COOKIE=false')
if (!fs.existsSync('.env.local'))
  fs.writeFileSync('.env.local', env, { flag: 'wx', mode: 0o600 })
else if (process.argv.includes('--rotate')) {
  const current = fs.readFileSync('.env.local', 'utf8')
  if (!/^ADMIN_HASH=.*$/m.test(current)) throw Error('Missing ADMIN_HASH line')
  fs.writeFileSync(
    '.env.local',
    current.replace(/^ADMIN_HASH=.*$/m, 'ADMIN_HASH=' + hash),
  )
} else
  throw Error(
    'Configuration exists. Use npm run setup -- --rotate to replace the local password.',
  )
console.log(
  'Save this password privately. It will only be printed once.\n' + password,
)
