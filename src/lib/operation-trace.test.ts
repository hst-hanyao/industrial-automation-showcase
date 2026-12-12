import { describe, expect, it } from 'vitest'
import snippets from '../data/hmi-source-snippets.json'
import { lastStep, traceFrame, traceSteps } from './operation-trace'

describe('single valve teaching trace', () => {
  it('receives the same request before either interlock decision', () => {
    for (let i = 0; i < 4; i++) expect(traceFrame('normal', i)).toEqual(traceFrame('blocked', i))
    expect(traceFrame('blocked', 3)).toMatchObject({ received: true, permit: undefined, output: false })
  })
  it('separates permission, output and position confirmation', () => {
    expect(traceFrame('normal', 4)).toMatchObject({ permit: true, output: false })
    expect(traceFrame('normal', 5)).toMatchObject({ output: true, feedback: false })
    expect(traceFrame('normal', 6).feedback).toBe(true)
    expect(traceFrame('normal', lastStep).source).toBe('shell-read')
  })
  it('never energizes or reports arrival for the rejected request', () => {
    for (let i = 0; i <= lastStep; i++) {
      const f = traceFrame('blocked', i)
      expect(f.output || f.feedback).toBe(false)
      if (i >= 4) expect(f.permit).toBe(false)
    }
  })
  it('uses published WPF excerpts and leaves PLC frames labelled separately', () => {
    traceSteps.forEach((_, i) => {
      const id = traceFrame('normal', i).source
      if (i >= 3 && i <= 6) expect(id).toBeUndefined()
      else expect(snippets.some(s => s.id === id && s.lines.length > 0)).toBe(true)
    })
  })
})
