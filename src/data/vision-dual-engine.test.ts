import { describe, expect, it } from 'vitest'
import { getCapability, localMediaFiles } from './capabilities'
import { visionEngines } from './vision-dual-engine'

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

  it('registers the wafer EBR sample, detected output, and UI screenshot and keeps the wafer diagram on section 1', () => {
    const vision = getCapability('vision')
    const waferSection = vision.sections.find((section) => section.id === 'wafer-edge')

    expect(localMediaFiles).toContain('wafer-ebr-sample.webp')
    expect(localMediaFiles).toContain('wafer-ebr-detected.webp')
    expect(localMediaFiles).toContain('opencv-wafer-inspection.webp')
    expect(waferSection?.diagram).toBe('wafer')
  })
})
