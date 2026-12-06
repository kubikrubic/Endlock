const { cpSync, mkdirSync, rmSync } = require('node:fs')
const { join } = require('node:path')
const { execSync } = require('node:child_process')

const root = join(__dirname, '..')
const source = join(root, 'server')
const target = join(root, 'server-release')

rmSync(target, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 300
})
mkdirSync(target, { recursive: true })

cpSync(join(source, 'dist'), join(target, 'dist'), {
    recursive: true
})

cpSync(
    join(source, 'package.json'),
    join(target, 'package.json')
)

cpSync(
    join(source, 'package-lock.json'),
    join(target, 'package-lock.json')
)

execSync('npm ci --omit=dev', {
    cwd: target,
    stdio: 'inherit'
})

console.log('Server release prepared successfully')