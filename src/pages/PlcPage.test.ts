import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PlcControlWorkbench from '../components/plc/PlcControlWorkbench'

describe('PlcControlWorkbench SSR rendering', () => {
  it('renders the chamber workbench and the complete source catalog', () => {
    const html = renderToStaticMarkup(createElement(PlcControlWorkbench))
    for (const label of ['松下伺服轴', '安川 DD 轴', '磁悬浮泵', '精密加液泵', '参数与位置', '模式仲裁',
      'ACT_HostCommand', 'E_ChamberMode', 'SemiAuto', '54 个文件', 'FB_DosingPump', 'FB_MagPump']) {
      expect(html.includes(label), label).toBe(true)
    }
    expect(html).toMatch(/<strong>声明区<\/strong>.*role="separator".*<strong>程序区<\/strong>/s)
    expect(html).toContain('aria-orientation="horizontal"')
    expect(html).toContain('复制声明区代码')
    expect(html).not.toContain('下载')
    expect(html).toContain('复制程序区代码')
    for (const stale of ['完整源码', '四类阀门', '尚未实现', '预留模块']) {
      expect(html.includes(stale), stale).toBe(false)
    }
  })

  it('gives declaration-only files the entire reader', () => {
    const html = renderToStaticMarkup(createElement(PlcControlWorkbench, { initialFileId: 'Chamber_Recipe' }))
    expect(html).toContain('复制声明区代码')
    expect(html).not.toContain('下载')
    expect(html).not.toContain('role="separator"')
    expect(html).not.toContain('复制程序区代码')
  })

  it.each([
    ['alarm', ['FB_Chamber_Alarm', 'ACT_RealTimeAlarm', 'A00–A03']],
    ['parameters', ['ACT_WritePersistentData', 'ACT_AxisPosition', 'bAtHome']],
    ['auto', ['FB_Chamber_Auto', 'bRecipeAccepted', 'bNewRecipe', 'nStep = 0']],
    ['io-mapping', ['OutputMapping', 'stCH1Output', '通道 0']],
    ['state-publish', ['ACT_PublishHMI', 'bCH1AxisStateLock', 'bCH1PumpStateLock', 'udiSequenceBegin']],
  ] as const)('renders the %s deep link', (initialModuleId, labels) => {
    const html = renderToStaticMarkup(createElement(PlcControlWorkbench, { initialModuleId }))
    for (const label of labels) expect(html.includes(label), label).toBe(true)
  })
})
