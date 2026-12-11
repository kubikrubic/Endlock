import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const DATA_DIRECTORY = resolve(
  process.env.ENDLOCK_DATA_DIR || resolve(__dirname, '..', 'data')
)

mkdirSync(DATA_DIRECTORY, { recursive: true })

function loadJwtSecret(): string {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET
  }

  const secretPath = resolve(DATA_DIRECTORY, 'jwt-secret.key')

  try {
    return readFileSync(secretPath, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error
    }

    const secret = randomBytes(32).toString('hex')

    writeFileSync(secretPath, secret, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600
    })

    return secret
  }
}

export const JWT_SECRET = loadJwtSecret()
