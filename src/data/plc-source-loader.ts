import manifestJson from './plc-source/manifest.json'
import type { SourceLanguage } from '../lib/source-highlight'

export type PlcSourceGroupId =
  | 'control-axis'
  | 'control-pump'
  | 'control-valve'
  | 'equipment-chamber'
  | 'tasks-unit'
  | 'duts-gvls'

export type PlcSourceShardId = 'axes' | 'dosing' | 'pump-valves' | 'system'

export interface PlcSourceGroupMeta {
  readonly id: PlcSourceGroupId
  readonly label: string
  readonly shortLabel: string
  readonly description: string
}

export interface PlcSourceSectionMeta {
  readonly id: string
  readonly label: string
  readonly lineCount: number
}

export interface PlcSourceFileMeta {
  readonly id: string
  readonly name: string
  readonly path: string
  readonly ext: string
  readonly language: SourceLanguage
  readonly group: PlcSourceGroupId
  readonly shard: PlcSourceShardId
  readonly summary: string
  readonly lineCount: number
  readonly sections: readonly PlcSourceSectionMeta[]
}

export interface PlcSourceManifest {
  readonly snapshot: {
    readonly project: string
    readonly revision: string
    readonly capturedAt: string
    readonly fileCount: number
  }
  readonly groups: readonly PlcSourceGroupMeta[]
  readonly files: readonly PlcSourceFileMeta[]
}

export interface PlcSourceSectionContent {
  readonly id: string
  readonly label: string
  readonly language: SourceLanguage
  readonly startLine: number
  readonly lines: readonly string[]
}

export interface PlcSourceFileContent {
  readonly meta: PlcSourceFileMeta
  readonly sections: readonly PlcSourceSectionContent[]
  readonly allSection: PlcSourceSectionContent
}

type ShardPayload = Record<string, readonly PlcSourceSectionContent[]>

export const plcSourceManifest = manifestJson as PlcSourceManifest

const fileMetaById = new Map<string, PlcSourceFileMeta>(
  plcSourceManifest.files.map((file) => [file.id, file]),
)

const shardCache = new Map<PlcSourceShardId, Promise<ShardPayload>>()

function importShard(shardId: PlcSourceShardId): Promise<ShardPayload> {
  const cached = shardCache.get(shardId)
  if (cached) return cached

  let loader: Promise<{ default: unknown }>
  switch (shardId) {
    case 'axes':
      loader = import('./plc-source/shard-axes.json')
      break
    case 'dosing':
      loader = import('./plc-source/shard-dosing.json')
      break
    case 'pump-valves':
      loader = import('./plc-source/shard-pump-valves.json')
      break
    case 'system':
      loader = import('./plc-source/shard-system.json')
      break
  }

  const promise = loader.then((mod) => mod.default as ShardPayload)
  shardCache.set(shardId, promise)
  return promise
}

function buildAllSection(meta: PlcSourceFileMeta, sections: readonly PlcSourceSectionContent[]): PlcSourceSectionContent {
  if (sections.length === 1 && sections[0]) {
    return {
      id: 'all',
      label: '完整源码',
      language: sections[0].language,
      startLine: 1,
      lines: sections[0].lines,
    }
  }
  const merged: string[] = []
  sections.forEach((section, index) => {
    if (index > 0) merged.push('')
    merged.push(`// ===== ${section.label} =====`)
    merged.push(...section.lines)
  })
  return {
    id: 'all',
    label: '完整源码',
    language: meta.language,
    startLine: 1,
    lines: merged,
  }
}

export function getPlcSourceFileMeta(fileId: string): PlcSourceFileMeta | undefined {
  return fileMetaById.get(fileId)
}

export async function loadPlcSourceFile(fileId: string): Promise<PlcSourceFileContent | undefined> {
  const meta = fileMetaById.get(fileId)
  if (!meta) return undefined
  const shard = await importShard(meta.shard)
  const sections = shard[meta.id]
  if (!sections) return undefined
  return {
    meta,
    sections,
    allSection: buildAllSection(meta, sections),
  }
}
