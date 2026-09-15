import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(file) : [file]
  })
const relative = (file) => path.relative(root, file).replaceAll('\\', '/')
const problems = []
for (const file of walk(path.join(root, 'src')).filter((file) => /\.tsx?$/.test(file))) {
  const from = relative(file)
  const text = fs.readFileSync(file, 'utf8')
  const feature = from.match(/^src\/features\/([^/]+)\//)?.[1]
  for (const [, specifier] of text.matchAll(/(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g)) {
    if (!specifier.startsWith('.')) continue
    const target = relative(path.resolve(path.dirname(file), specifier))
    const targetFeature = target.match(/^src\/features\/([^/]+)\//)?.[1]
    if (feature && targetFeature && feature !== targetFeature)
      problems.push(`${from}: cross-feature dependency ${specifier}`)
    if (/^src\/(api|components|lib)\//.test(from) && targetFeature)
      problems.push(`${from}: shared code must not depend on a feature`)
    if (
      from.startsWith('src/mocks/') &&
      ['src/api/client', 'src/auth/AuthProvider'].includes(target)
    )
      problems.push(`${from}: mock must use session/error primitives, not the live client/provider`)
  }
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
} else console.log('Architecture boundaries: OK')
