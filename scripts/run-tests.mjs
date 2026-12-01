import { spawnSync } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'

// Vitest 4 currently loads a second runtime when Windows provides a lowercase
// drive letter through process.cwd(). Invoke its entry point by an uppercase
// absolute path so local runs match CI behaviour.
const root = process.cwd()
const normalizedRoot = /^[a-z]:/.test(root) ? root[0].toUpperCase() + root.slice(1) : root
const vitestEntry = path.join(normalizedRoot, 'node_modules', 'vitest', 'vitest.mjs')
const result = spawnSync(process.execPath, [vitestEntry, 'run', ...process.argv.slice(2)], {
  cwd: normalizedRoot,
  stdio: 'inherit',
  windowsHide: true,
})

if (result.error) throw result.error
process.exit(result.status ?? 1)
