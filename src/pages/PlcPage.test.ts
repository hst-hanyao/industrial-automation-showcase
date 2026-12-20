import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PlcControlWorkbench from '../components/plc/PlcControlWorkbench'

describe('PlcControlWorkbench SSR rendering', () => {
  it('renders the four Control-layer equipment blocks, four module tabs, chamber modes, and 58-file source browser', () => {
    const html = renderToStaticMarkup(createElement(PlcControlWorkbench))
    expect(html).toContain('FB_AxisPanasonic')
    expect(html).toContain('松下伺服轴')
    expect(html).toContain('安川 DD 轴')
    expect(html).toContain('磁悬浮泵')
    expect(html).toContain('精密加液泵')
    expect(html).toContain('四类阀门')
    expect(html).toContain('命令')
    expect(html).toContain('手动')
    expect(html).toContain('Interlock')
    expect(html).toContain('状态发布')
    expect(html).toContain('FB_Chamber_HostCommand')
    expect(html).toContain('E_ChamberMode')
    expect(html).toContain('58 个文件')
    expect(html).toContain('FB_DosingPump')
    expect(html).toContain('FB_MagPump')
    expect(html).toContain('FB_AxisYaskawa')
  })

  it('renders the selected StatePublish module panel when initialModuleId is state-publish', () => {
    const html = renderToStaticMarkup(
      createElement(PlcControlWorkbench, { initialModuleId: 'state-publish' }),
    )
    expect(html).toContain('FB_Chamber_StatePublish')
    expect(html).toContain('Chamber_PermitState')
    expect(html).toContain('udiPublishSeq')
    expect(html).toContain('OutputMapping')
    expect(html).toContain('bCH1AxisStateLock')
    expect(html).toContain('HMI_State')
  })
})
