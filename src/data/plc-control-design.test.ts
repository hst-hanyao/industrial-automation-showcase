import { describe, expect, it } from 'vitest'
import {
  plcChamberModes,
  plcControlDevices,
  plcModuleLayers,
} from './plc-control-design'
import {
  getPlcSourceFileMeta,
  loadPlcSourceFile,
  plcSourceManifest,
} from './plc-source-loader'
import architecture from '../plc/architecture-data.json'
import nodesA from '../plc/architecture-nodes-a.json'
import nodesB from '../plc/architecture-nodes-b.json'

describe('PLC Control-layer design & source manifest', () => {
  it('covers the task programs, four devices and chamber interfaces', () => {
    expect(plcControlDevices.map(item => item.id)).toEqual(['panasonic', 'yaskawa', 'mag-pump', 'dosing-pump'])
    expect(plcModuleLayers.map(item => item.id)).toEqual([
      'command', 'parameters', 'alarm', 'interlock', 'manual', 'auto', 'state-publish', 'io-mapping',
    ])
    expect(plcChamberModes.map(item => item.mode)).toEqual(['Unknown', 'Manual', 'SemiAuto', 'Online'])
    expect(plcSourceManifest.snapshot.fileCount).toBe(plcSourceManifest.files.length)
    expect(plcSourceManifest.files.every(file => file.language === 'st')).toBe(true)
    for (const id of ['Scheduler', 'ModuleInvocation', 'FB_AuxStation', 'ComTask', 'MotionTask', 'LogicTask']) {
      expect(getPlcSourceFileMeta(id), id).toBeUndefined()
    }
    for (const id of ['Chamber_Recipe', 'Chamber_SchedulerInput', 'Chamber_SchedulerOutput',
      'Chamber_AxisSetting', 'Chamber_AlarmSetting', 'POU2ms_Logic', 'POU1ms_Com', 'POU1ms_Motion', 'StatePublish']) {
      expect(getPlcSourceFileMeta(id), id).toBeDefined()
    }
  })

  it('keeps all diagram targets and source actions reachable', () => {
    const nodes = [...nodesA, ...nodesB]
    const ids = new Set(nodes.map(node => node.id))
    expect(ids.size).toBe(nodes.length)
    for (const node of nodes) {
      const [file, action] = node.source.split('.')
      const meta = getPlcSourceFileMeta(file!)
      expect(meta, node.id).toBeDefined()
      if (action) expect(meta?.sections.map(section => section.label)).toContain(action)
    }
    for (const edge of architecture.edges) {
      expect(ids.has(edge.from) && ids.has(edge.to)).toBe(true)
    }
    const steps = [...architecture.walkthrough, ...architecture.operationFlows.flatMap(flow => [...flow.normal, ...flow.alarm])]
    for (const step of steps) expect(ids.has(step.node), step.title).toBe(true)
  })

  it('resolves every referenced fileId and sectionId from the manifest', async () => {
    const links = [
      ...plcControlDevices.flatMap((device) => [
        ...device.sourceLinks,
        ...device.callChain
          .filter((step): step is typeof step & { fileId: string } => Boolean(step.fileId))
          .map((step) => ({ fileId: step.fileId, sectionId: step.sectionId })),
      ]),
      ...plcModuleLayers.flatMap((mod) => [
        ...mod.sourceLinks,
        ...mod.callChain
          .filter((step): step is typeof step & { fileId: string } => Boolean(step.fileId))
          .map((step) => ({ fileId: step.fileId, sectionId: step.sectionId })),
      ]),
    ]

    for (const link of links) {
      const meta = getPlcSourceFileMeta(link.fileId)
      expect(meta, link.fileId).toBeDefined()
      if (link.sectionId) {
        expect(meta?.sections.some((sec) => sec.id === link.sectionId), `${link.fileId}#${link.sectionId}`).toBe(true)
      }
    }

    const panasonic = await loadPlcSourceFile('FB_AxisPanasonic')
    expect(panasonic?.sections.some((sec) => sec.id === 'action-act_home')).toBe(true)
    expect(panasonic?.meta.lineCount).toBeGreaterThan(500)
  })

  it('loads every extracted PLC source file across the four shards with non-empty lines', async () => {
    for (const meta of plcSourceManifest.files) {
      const loaded = await loadPlcSourceFile(meta.id)
      expect(loaded, meta.id).toBeDefined()
      expect(loaded?.sections[0]?.label, meta.id).toBe('声明区')
      if (meta.ext === '.TcPOU') expect(loaded?.sections[1]?.label).toBe('程序区')
      else expect(loaded?.sections).toHaveLength(1)
      for (const sec of loaded?.sections ?? []) {
        expect(sec.language).toBe('st')
        expect(sec.lines.join('\n')).not.toMatch(/<\?xml|TcPlcObject|<!\[CDATA|<LineId|<TaskFBGuid>|\{[0-9a-f-]{36}\}/i)
        expect(sec.lines.length, `${meta.id}#${sec.id}`).toBeGreaterThan(0)
      }
    }
  })

  it('follows the single chamber scan and the two recipe sources', async () => {
    const source = async (id: string) => (await loadPlcSourceFile(id))?.sections.flatMap(section => section.lines).join('\n')
    expect(await source('POU2ms_Logic')).toMatch(/InputMapping\(\);.*bCH1AxisStateLock.*bCH1PumpStateLock.*fbCH1\(.*OutputMapping\(\);.*StatePublish\(/s)
    expect(await source('FB_Chamber')).toMatch(/ACT_HostCommand\(\);.*ACT_AxisPosition\(\);.*fbError\(.*ACT_ManageMode\(\);.*fbManual\(.*fbAuto\(.*ACT_PublishScheduler\(\);.*ACT_PublishHMI\(\);/s)
    expect(await source('FB_Chamber_Auto')).toMatch(/nStep = 0.*SemiAuto:.*stActiveRecipe := stHostRecipe.*Online:.*bNewRecipe AND NOT bRecipeAccepted.*stActiveRecipe := stSchedulerIn.stRecipe.*bRecipeAccepted := TRUE/s)
    expect(await source('StatePublish')).toMatch(/\.udiSequenceBegin := _udiSeq;.*\.CH1_State\s*:= stCH1State;.*\.udiSequenceEnd\s*:= _udiSeq;/s)
    expect(await source('OutputMapping')).not.toContain('GVL_HMI.State')
    expect(await source('GVL_HMI')).not.toContain('aDosingPumpCommand')
    for (const id of ['FB_Chamber_Interlock', 'FB_Chamber_HostCommand', 'FB_Chamber_StatePublish']) {
      expect(getPlcSourceFileMeta(id)).toBeUndefined()
    }
  })

  it('contains no stale variable names or outdated alarm FB names in the PLC architecture diagram', () => {
    const serialized = JSON.stringify([nodesA, nodesB])
    const legacyPrefix = ['FB', 'P' + 'LT'].join('_')
    for (const stale of ['GVL_HMI.HMI', 'GVL_Command', `${legacyPrefix}_AlarmDetection`, legacyPrefix]) {
      expect(serialized).not.toContain(stale)
    }
  })

  it('contains no forbidden publication terms in Control design metadata', () => {
    const serialized = JSON.stringify({
      plcControlDevices,
      plcModuleLayers,
      plcChamberModes,
    })
    for (const forbidden of ['Lam', 'Novellus', 'lamresearch', '待核实', '未核实', '官方案例', '专家', '精通']) {
      expect(serialized).not.toContain(forbidden)
    }
  })
})
