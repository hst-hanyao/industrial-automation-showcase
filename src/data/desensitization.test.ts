import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { describe, expect, it } from 'vitest'

const repoRoot = fileURLToPath(new URL('../../', import.meta.url))
const TEXT_EXTS = new Set([
  '.ts', '.tsx', '.js', '.mjs', '.json', '.css', '.html', '.md',
  '.TcPOU', '.TcDUT', '.TcGVL', '.TcTTO', '.plcproj', '.xml',
])

const GENERAL_RULES: readonly { readonly label: string; readonly pattern: RegExp }[] = [
  { label: 'PLT identifier', pattern: /plt/i },
  { label: 'SRD/APT station code', pattern: /\b(?:SRD|APT)\d*\b/ },
  { label: 'pump vendor/model', pattern: /PanShi|磐石|DuKe|度科|INFUSETEK|SP60/i },
  { label: 'cathode process term', pattern: /阴极|Cathode/i },
  { label: 'private LAN IP', pattern: /192\.168\.3\./ },
  {
    label: 'private project/commit identifier',
    pattern: /Untitled1|PumpHmi|WaferElectroplating|d4349bbccffce50577e07098ba916c755859f820|41df76e/,
  },
  {
    label: 'OEM syringe protocol/calibration',
    pattern: /V600IA1440OA0R|\bZ1R\b|250\s*[µμu]L|SP60-1A\s*手册/i,
  },
]

const PORT_RULE = /\b500[1-8]\b/

function collectTextFiles(dir: string): string[] {
  const out: string[] = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...collectTextFiles(abs))
    } else if (TEXT_EXTS.has(path.extname(entry.name))) {
      out.push(abs)
    }
  }
  return out
}

describe('website code desensitization guard', () => {
  it('removes internal plc-source/docs directory and keeps 67 valid PLC XML sources with unique GUIDs', () => {
    expect(fs.existsSync(path.join(repoRoot, 'plc-source', 'docs'))).toBe(false)

    const plcDir = path.join(repoRoot, 'plc-source', 'PlcDemo')
    expect(fs.existsSync(path.join(plcDir, 'PlcDemo.plcproj'))).toBe(true)

    const plcFiles = collectTextFiles(plcDir).filter((file) =>
      ['.TcPOU', '.TcDUT', '.TcGVL', '.TcTTO'].includes(path.extname(file)),
    )
    expect(plcFiles).toHaveLength(67)
    const project = fs.readFileSync(path.join(plcDir, 'PlcDemo.plcproj'), 'utf8')
    const compilePaths = Array.from(project.matchAll(/<Compile Include="([^"]+)"/g), match => match[1]!.replaceAll('\\', '/'))
    expect(compilePaths.sort()).toEqual(plcFiles.map(file => path.relative(plcDir, file).replaceAll('\\', '/')).sort())

    const seenGuids = new Set<string>()
    for (const file of plcFiles) {
      const ext = path.extname(file)
      const baseName = path.basename(file, ext)
      const content = fs.readFileSync(file, 'utf8')
      const rel = path.relative(plcDir, file).replace(/\\/g, '/')

      const declarations = content.matchAll(/<Declaration><!\[CDATA\[([\s\S]*?)\]\]><\/Declaration>/g)
      for (const [, block] of declarations) {
        for (const line of block!.split(/\r?\n/)) {
          if (/^\s*\w+(?:\s+AT\s+%\w+\*)?\s*:(?!=)[^;]+;/.test(line)) {
            expect(line, rel).toMatch(/\/\/.*[\u4e00-\u9fff]/)
          }
        }
      }

      const topMatch =
        ext === '.TcPOU'
          ? content.match(/<POU\s+Name="([^"]+)"\s+Id="(\{[^"]+\})"/)
          : ext === '.TcDUT'
            ? content.match(/<DUT\s+Name="([^"]+)"\s+Id="(\{[^"]+\})"/)
            : ext === '.TcGVL'
              ? content.match(/<GVL\s+Name="([^"]+)"\s+Id="(\{[^"]+\})"/)
              : content.match(/<TcPlcObject\b[\s\S]*?<Name>([^<]+)<\/Name>/)

      if (ext !== '.TcTTO') {
        expect(topMatch, `${rel} top-level XML node`).not.toBeNull()
        expect(topMatch?.[1], `${rel} XML Name matches filename`).toBe(baseName)
        const guid = topMatch?.[2]?.toLowerCase() ?? ''
        expect(guid, `${rel} GUID`).toMatch(/^\{[0-9a-f-]{36}\}$/)
        expect(seenGuids.has(guid), `${rel} duplicate GUID ${guid}`).toBe(false)
        seenGuids.add(guid)
      }
    }
  })

  it('contains zero desensitized identifiers across src/, plc-source/, and scripts/', () => {
    const scanRoots = ['src', 'plc-source', 'scripts']
    const violations: string[] = []

    for (const rootName of scanRoots) {
      const absRoot = path.join(repoRoot, rootName)
      for (const file of collectTextFiles(absRoot)) {
        const rel = path.relative(repoRoot, file).replace(/\\/g, '/')
        if (rel === 'src/data/desensitization.test.ts') continue

        const content = fs.readFileSync(file, 'utf8').replace(/waferplt/gi, '')
        for (const rule of GENERAL_RULES) {
          const match = content.match(rule.pattern)
          if (match) {
            violations.push(`${rel}: ${rule.label} (${match[0]})`)
          }
        }
        if (
          rel.startsWith('plc-source/') ||
          rel.startsWith('src/data/') ||
          rel.startsWith('src/plc/')
        ) {
          const portMatch = content.match(PORT_RULE)
          if (portMatch) {
            violations.push(`${rel}: legacy gateway port (${portMatch[0]})`)
          }
        }
      }
    }

    expect(violations).toEqual([])
  })
})
