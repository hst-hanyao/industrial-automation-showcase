import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PlcControlWorkbench from '../components/plc/PlcControlWorkbench'

describe('PlcControlWorkbench SSR rendering', () => {
  it('renders the four Control-layer equipment blocks, four module tabs, chamber modes, and 53-file source browser', () => {
    const html = renderToStaticMarkup(createElement(PlcControlWorkbench))
    expect(html).toContain('FB_AxisPanasonic')
    expect(html).toContain('松下伺服轴')
    expect(html).toContain('安川 DD 轴')
    expect(html).toContain('磐石泵')
    expect(html).toContain('度科注射泵')
    expect(html).toContain('四类阀门')
    expect(html).toContain('命令')
    expect(html).toContain('手动')
    expect(html).toContain('Interlock')
    expect(html).toContain('状态发布')
    expect(html).toContain('FB_PLT_HostCommand')
    expect(html).toContain('E_PLTMode')
    expect(html).toContain('58 个文件')
    expect(html).toContain('FB_DuKePump')
    expect(html).toContain('FB_PanShiPump')
    expect(html).toContain('FB_AxisYaskawa')
  })

  it('renders the selected StatePublish module panel when initialModuleId is state-publish', () => {
    const html = renderToStaticMarkup(
      createElement(PlcControlWorkbench, { initialModuleId: 'state-publish' }),
    )
    expect(html).toContain('FB_PLT_StatePublish')
    expect(html).toContain('PLT_PermitState')
    expect(html).toContain('udiPublishSeq')
    expect(html).toContain('OutputMapping')
    expect(html).toContain('bPLT1AxisStateLock')
    expect(html).toContain('HMI_State')
  })
})
