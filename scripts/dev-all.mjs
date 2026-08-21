import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const isWindows = process.platform === 'win32'

const processes = [
  {
    name: 'frontend',
    cwd: rootDir,
    command: 'npm',
    args: ['run', 'dev'],
  },
  {
    name: 'backend',
    cwd: path.join(rootDir, 'backend'),
    command: 'npm',
    args: ['run', 'dev'],
  },
]

const children = processes.map((processConfig) => {
  const command = isWindows ? 'cmd.exe' : processConfig.command
  const args = isWindows
    ? ['/d', '/s', '/c', processConfig.command, ...processConfig.args]
    : processConfig.args

  const child = spawn(command, args, {
    cwd: processConfig.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[${processConfig.name}] ${chunk}`)
  })

  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[${processConfig.name}] ${chunk}`)
  })

  child.on('error', (error) => {
    console.error(`[${processConfig.name}] failed to start: ${error.message}`)
  })

  child.on('exit', (code) => {
    console.log(`[${processConfig.name}] exited with code ${code}`)
  })

  return child
})

function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill()
    }
  }
}

process.on('SIGINT', () => {
  shutdown()
  process.exit(0)
})

process.on('SIGTERM', () => {
  shutdown()
  process.exit(0)
})