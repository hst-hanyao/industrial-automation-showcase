import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PlcControlWorkbench from '../components/plc/PlcControlWorkbench'

describe('PlcControlWorkbench SSR rendering', () => {
  it('renders the four Control-layer equipment blocks, seven module tabs, chamber modes, and 61-file source browser', () => {
    const html = renderToStaticMarkup(createElement(PlcControlWorkbench))
    expect(html).toContain('FB_AxisPanasonic')
    expect(html).toContain('松下伺服轴')
    expect(html).toContain('安川 DD 轴')
    expect(html).toContain('磁悬浮泵')
    expect(html).toContain('精密加液泵')
    expect(html).toContain('四类阀门')
    expect(html).toContain('命令')
    expect(html).toContain('Alarm')
    expect(html).toContain('手动')
    expect(html).toContain('Interlock')
    expect(html).toContain('Auto')
    expect(html).toContain('状态发布')
    expect(html).toContain('I/O 映射')
    expect(html).toContain('FB_Chamber_HostCommand')
    expect(html).toContain('E_ChamberMode')
    expect(html).toContain('61 个文件')
    expect(html).toContain('FB_DosingPump')
    expect(html).toContain('FB_MagPump')
    expect(html).toContain('FB_AxisYaskawa')
  })

  it('renders the selected Alarm, Auto, and StatePublish module panels', () => {
    const alarmHtml = renderToStaticMarkup(
      createElement(PlcControlWorkbench, { initialModuleId: 'alarm' }),
    )
    expect(alarmHtml).toContain('FB_Chamber_Alarm')
    expect(alarmHtml).toContain('Chamber_AlarmState')
    expect(alarmHtml).toContain('ACT_CheckPermitLost')

    const autoHtml = renderToStaticMarkup(
      createElement(PlcControlWorkbench, { initialModuleId: 'auto' }),
    )
    expect(autoHtml).toContain('FB_Chamber_Auto')
    expect(autoHtml).toContain('800')
    expect(autoHtml).toContain('900')
    expect(autoHtml).toContain('bStartAccepted')
    expect(autoHtml).toContain('tAcceptTimeout')
    expect(autoHtml).toContain('tMoveTimeout')

    const ioHtml = renderToStaticMarkup(
      createElement(PlcControlWorkbench, { initialModuleId: 'io-mapping' }),
    )
    expect(ioHtml).toContain('POU2ms_Logic')
    expect(ioHtml).toContain('_bDoChannelConflict')
    expect(ioHtml).toContain('stCH1Output')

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
