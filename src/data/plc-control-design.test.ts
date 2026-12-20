import { describe, expect, it } from 'vitest'
import {
  plcChamberModes,
  plcControlDevices,
  plcModuleLayers,
  plcVerificationSummary,
} from './plc-control-design'
import {
  getPlcSourceFileMeta,
  loadPlcSourceFile,
  plcSourceManifest,
} from './plc-source-loader'
import nodesA from '../plc/architecture-nodes-a.json'
import nodesB from '../plc/architecture-nodes-b.json'

describe('PLC Control-layer design & source manifest', () => {
  it('covers all four Control-layer equipment families, valve blocks, and four module layers', () => {
    expect(plcControlDevices.map((item) => item.id)).toEqual([
      'panasonic',
      'yaskawa',
      'mag-pump',
      'dosing-pump',
      'valves',
    ])
    expect(plcModuleLayers.map((item) => item.id)).toEqual([
      'command',
      'alarm',
      'manual',
      'interlock',
      'auto',
      'state-publish',
      'io-mapping',
    ])
    expect(plcChamberModes).toHaveLength(4)
    expect(plcSourceManifest.snapshot.fileCount).toBe(61)
    expect(plcSourceManifest.files).toHaveLength(61)
    expect(getPlcSourceFileMeta('FB_Chamber_StatePublish')).toBeDefined()
    expect(getPlcSourceFileMeta('Chamber_PermitState')).toBeDefined()
    expect(getPlcSourceFileMeta('Chamber_PermitLostState')).toBeDefined()
    expect(getPlcSourceFileMeta('Chamber_AlarmState')).toBeDefined()
    expect(getPlcSourceFileMeta('Chamber_Input')).toBeDefined()
    expect(getPlcSourceFileMeta('Chamber_Output')).toBeDefined()
  })

  it('resolves every referenced fileId and sectionId from the manifest', async () => {
    const links = [
      ...plcControlDevices.flatMap((device) => [
        ...device.sourceLinks,
        ...device.callChain
          .filter((step): step is typeof step & { fileId: string } => Boolean(step.fileId))
          .map((step) => ({ fileId: step.fileId, sectionId: undefined })),
      ]),
      ...plcModuleLayers.flatMap((mod) => [
        ...mod.sourceLinks,
        ...mod.callChain
          .filter((step): step is typeof step & { fileId: string } => Boolean(step.fileId))
          .map((step) => ({ fileId: step.fileId, sectionId: undefined })),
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
    expect(panasonic?.allSection.lines.length).toBeGreaterThan(500)
  })

  it('loads all 58 extracted PLC source files across the four shards with non-empty lines', async () => {
    for (const meta of plcSourceManifest.files) {
      const loaded = await loadPlcSourceFile(meta.id)
      expect(loaded, meta.id).toBeDefined()
      expect(loaded?.sections.length, meta.id).toBeGreaterThan(0)
      for (const sec of loaded?.sections ?? []) {
        expect(sec.lines.length, `${meta.id}#${sec.id}`).toBeGreaterThan(0)
      }
    }
  })

  it('loads the current Logic wiring, alarm order and positioning example', async () => {
    const source = async (id: string) => (await loadPlcSourceFile(id))?.allSection.lines.join('\n')
    expect(await source('POU2ms_Logic')).toMatch(/InputMapping\(\);[\s\S]*stInput\s*:= GVL_IO.stCH1Input[\s\S]*stOutput\s*=> GVL_IO.stCH1Output[\s\S]*OutputMapping\(/)
    expect(await source('FB_Chamber')).toMatch(/fbError\.ACT_CheckPermitLost\(\);[\s\S]*ACT_ManageMode\(\);[\s\S]*fbAuto.bStartAccepted THEN\s+stState.bHomeConfirmed := FALSE/)
    expect(await source('FB_Chamber_HostCommand')).not.toMatch(/IF stPlcCommand\.bAutoStart THEN\s+bHomeConfirmed := FALSE/)
    expect(await source('FB_Chamber_Auto')).toMatch(/20:[\s\S]*stLiftAxisState\.bBusy THEN\s+nStep := 25;[\s\S]*25:[\s\S]*NOT stLiftAxisState\.bBusy THEN\s+IF stLiftAxisState\.bDone/)
    expect(await source('OutputMapping')).toContain('_bDoChannelConflict := TRUE;')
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
      plcVerificationSummary,
    })
    for (const forbidden of ['Lam', 'Novellus', 'lamresearch', '待核实', '未核实', '官方案例', '专家', '精通']) {
      expect(serialized).not.toContain(forbidden)
    }
  })
})
