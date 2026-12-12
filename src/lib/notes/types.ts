export const noteModuleIds = ['hmi', 'plc', 'motion', 'vision'] as const

export type NoteModuleId = (typeof noteModuleIds)[number]

export const practiceLinks: Record<NoteModuleId, { title: string; to: string }> = {
  hmi: { title: '查看状态读取链', to: '/hmi?chain=status' },
  plc: { title: '推演一次开阀', to: '/?tour=valve' },
  motion: { title: '查看多轴插补', to: '/hmi?section=motion-axes-buffer' },
  vision: { title: '打开视觉工作台', to: '/vision' },
}

export interface NoteModule {
  readonly id: NoteModuleId
  readonly name: string
  readonly shortName: string
  readonly description: string
  readonly accent: string
  readonly route: `/learn/${NoteModuleId}`
}

export interface NoteMeta {
  readonly moduleId: NoteModuleId
  readonly slug: string
  readonly title: string
  readonly date: string
  readonly summary: string
  readonly tags: readonly string[]
  readonly relatedSkill?: string
  readonly draft: boolean
  readonly filePath: string
}

export interface ParsedNote {
  readonly meta: NoteMeta
  readonly body: string
}

export interface NoteNeighbors {
  readonly previous?: NoteMeta
  readonly next?: NoteMeta
}

export const noteModules: readonly NoteModule[] = [
  {
    id: 'hmi',
    name: '上位机学习记录',
    shortName: '上位机',
    description: '界面架构、数据绑定、通信与运行时问题。',
    accent: '#2563eb',
    route: '/learn/hmi',
  },
  {
    id: 'plc',
    name: 'PLC 学习记录',
    shortName: 'PLC',
    description: '扫描周期、程序组织、状态机与工程实践。',
    accent: '#0e7490',
    route: '/learn/plc',
  },
  {
    id: 'motion',
    name: '运动控制学习记录',
    shortName: '运动控制',
    description: '轴控制、电子齿轮、凸轮与同步运动。',
    accent: '#7c3aed',
    route: '/learn/motion',
  },
  {
    id: 'vision',
    name: '机器视觉学习记录',
    shortName: '机器视觉',
    description: '成像、标定、定位算法与视觉项目流程。',
    accent: '#16a34a',
    route: '/learn/vision',
  },
]

export function isNoteModuleId(value: string): value is NoteModuleId {
  return noteModuleIds.some((moduleId) => moduleId === value)
}

export function getNoteModule(moduleId: NoteModuleId): NoteModule {
  const module = noteModules.find((candidate) => candidate.id === moduleId)
  if (!module) throw new Error(`未知学习模块：${moduleId}`)
  return module
}
