import { describe, expect, it } from 'vitest'
import { getPublishedNotes, noteIndex } from './notes/catalog'
import { searchSite } from './search-index'

describe('site search', () => {
  it('lists recent published notes, then the primary destinations', () => {
    expect(searchSite('  ').map(hit => hit.to)).toEqual([
      ...getPublishedNotes().slice(0, 5).map(n => '/learn/' + n.moduleId + '/' + n.slug),
      '/hmi', '/plc', '/vision', '/cases', '/electrical', '/learn', '/lab',
    ])
    for (const note of noteIndex.filter(n => n.draft)) {
      expect(searchSite(note.title).some(hit => hit.to.endsWith(note.slug))).toBe(false)
    }
  })

  it('ranks titles first and links directly to a matching case or panel', () => {
    for (const term of ['YOLO26s', '手势识别', '手指数量', '关键点']) {
      expect(searchSite(term)).toContainEqual(expect.objectContaining({ to: '/lab/gesture', group: '探索实验室' }))
    }
    expect(searchSite('项目管理')[0]).toMatchObject({ to: '/lab/projects', group: '探索实验室' })
    expect(searchSite('电气图纸')[0]).toMatchObject({ title: '电气设计', to: '/electrical' })
    expect(searchSite('逐线追溯')[0]?.to).toBe('/electrical?section=wiring-trace')
    expect(searchSite('电气选型')).toEqual([])
    expect(searchSite('pl c')[0]?.title).toContain('PLC')
    expect(searchSite('rs 485')[0]?.to).toBe('/cases?case=case-03-rs485-differential-floating')
    expect(searchSite('开阀')[0]?.to).toBe('/?tour=valve')
    expect(searchSite('配方接收').map(hit => hit.to)).toContain('/plc?view=operations')
    expect(searchSite('FB_AxisPanasonic')[0]?.to).toBe('/plc?section=plc-control-design')
    expect(searchSite('FB_DosingPump')[0]?.to).toBe('/plc?section=plc-control-design')
    expect(searchSite('ACT_HostCommand')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=command')
    expect(searchSite('FB_Chamber_Alarm')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=alarm')
    expect(searchSite('FB_Chamber_Manual')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=manual')
    expect(searchSite('ACT_ManageMode')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=interlock')
    expect(searchSite('FB_Chamber_Auto')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=auto')
    expect(searchSite('ACT_WritePersistentData')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=parameters')
    expect(searchSite('OutputMapping')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=io-mapping')
    expect(searchSite('OutputMapping').map(hit => hit.to)).toContain('/plc?section=plc-interlock-handoff&module=state-publish')
    expect(searchSite('bRecipeAccepted')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=auto')
    expect(searchSite('OutputDO_ChannelNumber')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=io-mapping')
    expect(searchSite('InputMapping')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=io-mapping')
    expect(searchSite('ACT_PublishHMI')[0]?.to).toBe('/plc?section=plc-interlock-handoff&module=state-publish')
    expect(searchSite('命令采样')).toContainEqual(expect.objectContaining({ to: '/plc?section=plc-interlock-handoff&module=command' }))
    for (const term of ['去边', '灰度化', '双圆拟合']) {
      expect(searchSite(term)[0]?.to).toBe('/vision?section=wafer-edge')
    }
    expect(searchSite('76 项原子')[0]?.to).toBe('/vision?engine=opencv')
    expect(searchSite('HALCON 24.11')[0]?.to).toBe('/vision?engine=halcon')
    expect(searchSite('手动 123xyz')).toEqual([])
    expect(searchSite('3D').filter(item => item.external)).toHaveLength(2)
  })
})
