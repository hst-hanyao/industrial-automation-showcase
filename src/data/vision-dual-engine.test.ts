import { describe, expect, it } from 'vitest'
import { getCapability, localMediaFiles } from './capabilities'
import { visionEngines } from './vision-dual-engine'
import { waferProcessSteps } from './wafer-steps'

describe('vision dual engine content consistency', () => {
  it('defines matching panel details, default panel, and declared preview media for each engine', () => {
    const declared = new Set<string>(localMediaFiles)

    for (const engine of visionEngines) {
      expect(engine.panels).toHaveLength(5)
      expect(engine.panelDetails).toHaveLength(engine.panels.length)
      expect(engine.defaultPanelIndex).toBeGreaterThanOrEqual(0)
      expect(engine.defaultPanelIndex).toBeLessThan(engine.panels.length)
      expect(engine.panelDetails[engine.defaultPanelIndex]?.inScreenshot).toBe(true)
      expect(declared.has(engine.previewMedia.file)).toBe(true)

      for (const detail of engine.panelDetails) {
        expect(detail.note.length).toBeGreaterThan(0)
        expect(detail.screenshotHint.length).toBeGreaterThan(0)
        expect(detail.checkPoints.length).toBeGreaterThan(0)
      }
    }
  })

  it('keeps the HALCON edition consistent across capabilities and dual-engine data', () => {
    const vision = getCapability('vision')
    const halcon = visionEngines.find((engine) => engine.id === 'halcon')

    expect(vision.lead).toContain('HALCON 24.11.1 Steady')
    expect(vision.lead).not.toContain('Progress')
    expect(halcon?.version).toContain('HALCON 24.11.1 Steady')
    expect(halcon?.version).not.toContain('Progress')
  })

  it('does not repeat the hero workbench screenshots inside lower vision sections', () => {
    const vision = getCapability('vision')
    const sectionFiles = vision.sections.flatMap((section) =>
      (section.media ?? []).map((media) => media.file),
    )

    expect(sectionFiles).not.toContain('vision-workbench.png')
    expect(sectionFiles).not.toContain('halcon-offline-roi.png')
  })

  it('registers all 15 wafer EBR pipeline steps starting from grayscale and keeps the wafer diagram on section 1', () => {
    const vision = getCapability('vision')
    const waferSection = vision.sections.find((section) => section.id === 'wafer-edge')
    const declared = new Set<string>(localMediaFiles)

    expect(waferSection?.diagram).toBe('wafer')
    expect(waferSection?.title).toContain('双圆')
    expect(waferSection?.summary).toContain('Huber')
    expect(waferSection?.points.join(' ')).toContain('31.05 px')
    expect(waferSection?.points.join(' ')).not.toContain('参考轮廓与检测轮廓需要先完成配准')
    expect(getCapability('hmi').title).toBe('上位机与运动控制')
    expect(waferProcessSteps).toHaveLength(15)
    expect(waferProcessSteps[1]?.operator).toContain('grayscale')

    for (const [idx, step] of waferProcessSteps.entries()) {
      expect(step.index).toBe(String(idx).padStart(2, '0'))
      expect(declared.has(step.media.file), `${step.media.file} should be registered`).toBe(true)
      expect(step.operator.length).toBeGreaterThan(0)
      expect(step.params.length).toBeGreaterThan(0)
      expect(step.change.length).toBeGreaterThan(0)
    }
  })
})
