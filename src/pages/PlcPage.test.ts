import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PlcControlWorkbench from '../components/plc/PlcControlWorkbench'

describe('PlcControlWorkbench SSR rendering', () => {
  it('renders the four Control-layer equipment blocks, chamber modes, and 53-file source browser', () => {
    const html = renderToStaticMarkup(createElement(PlcControlWorkbench))
    expect(html).toContain('FB_AxisPanasonic')
    expect(html).toContain('松下伺服轴')
    expect(html).toContain('安川 DD 轴')
    expect(html).toContain('磐石泵')
    expect(html).toContain('度科注射泵')
    expect(html).toContain('四类阀门')
    expect(html).toContain('E_PLTMode')
    expect(html).toContain('53 个文件')
    expect(html).toContain('FB_DuKePump')
    expect(html).toContain('FB_PanShiPump')
    expect(html).toContain('FB_AxisYaskawa')
  })
})
